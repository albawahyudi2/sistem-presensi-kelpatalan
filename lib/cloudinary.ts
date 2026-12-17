import { createHash } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";

export type PhotoRef = {
  type: "upload" | "authenticated";
  publicId: string;
  version?: string;
  format?: string;
};

export function parsePhotoUrl(url: string): PhotoRef | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.hostname !== "res.cloudinary.com") return null;
  const m = u.pathname.match(/^\/[^/]+\/image\/(upload|authenticated)\/(.+)$/);
  if (!m) return null;

  const parts = m[2].split("/").filter(Boolean);
  if (parts[0]?.startsWith("s--")) parts.shift();
  let version: string | undefined;
  if (parts[0] && /^v\d+$/.test(parts[0])) version = parts.shift()!.slice(1);
  if (parts.length === 0) return null;

  const joined = decodeURIComponent(parts.join("/"));
  const ext = joined.match(/\.([A-Za-z0-9]{2,5})$/);
  return {
    type: m[1] as PhotoRef["type"],
    publicId: ext ? joined.slice(0, -ext[0].length) : joined,
    version,
    format: ext?.[1],
  };
}

export function isTrustedPhotoUrl(
  url: string,
  userId: string,
  cloudName: string,
): boolean {
  if (!cloudName) return false;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  const ref = parsePhotoUrl(url);
  return (
    u.protocol === "https:" &&
    ref?.type === "authenticated" &&
    u.pathname.startsWith(`/${cloudName}/image/authenticated/`) &&
    ref.publicId.startsWith(`presensi/${userId}/`)
  );
}

// Tanda tangan URL Cloudinary: sha1(`public_id.format` + api_secret), base64 URL-safe, 8 karakter.
export function expectedSignature(ref: PhotoRef, secret: string): string {
  const toSign = ref.format ? `${ref.publicId}.${ref.format}` : ref.publicId;
  return createHash("sha1")
    .update(toSign + secret)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .slice(0, 8);
}

export const PHOTO_MAX_AGE_MS = 30 * 60 * 1000;

export type PhotoProof = "OK" | "BAD_SIGNATURE" | "STALE";

// Bukti bahwa foto benar-benar diunggah lewat Cloudinary milik kita dan baru saja:
// tanda tangan URL harus sah (tidak bisa dipalsukan tanpa rahasia API) dan nomor
// versi (waktu unggah dari server Cloudinary) harus dekat dengan waktu server.
export function checkPhotoProof(
  url: string,
  secret: string,
  now: Date,
  maxAgeMs = PHOTO_MAX_AGE_MS,
): PhotoProof {
  const ref = parsePhotoUrl(url);
  const sig = new URL(url).pathname.match(/\/s--([^/]{8})--\//)?.[1];
  if (!ref || !sig || sig !== expectedSignature(ref, secret)) {
    return "BAD_SIGNATURE";
  }
  const uploadedAt = Number(ref.version) * 1000;
  if (!Number.isFinite(uploadedAt)) return "STALE";
  return Math.abs(now.getTime() - uploadedAt) <= maxAgeMs ? "OK" : "STALE";
}

// Nilai env dirapikan: spasi/baris baru di ujung (sering terbawa saat ditempel ke
// dasbor Vercel) membuat nama cloud tidak cocok dengan URL foto, sementara unggahan
// tetap berhasil karena peramban membuang baris baru dari URL.
export function cloudinaryEnv() {
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? "",
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() ?? "",
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() ?? "",
  };
}

export function configureCloudinary() {
  const env = cloudinaryEnv();
  cloudinary.config({
    cloud_name: env.cloudName,
    api_key: env.apiKey,
    api_secret: env.apiSecret,
    secure: true,
  });
  return cloudinary;
}

export type PhotoVariant = "thumb" | "full";

export function deliveryUrl(
  ref: PhotoRef,
  variant: PhotoVariant,
  faceCrop: boolean,
): string {
  const c = configureCloudinary();
  const transformation =
    variant === "thumb"
      ? [
          faceCrop
            ? { width: 240, height: 240, crop: "thumb", gravity: "face" }
            : { width: 240, height: 240, crop: "fill", gravity: "auto" },
          { quality: "auto" },
        ]
      : [{ width: 1280, crop: "limit" }, { quality: "auto" }];

  return c.url(ref.publicId, {
    type: ref.type,
    sign_url: ref.type === "authenticated",
    secure: true,
    version: ref.version,
    format: ref.format,
    transformation,
  });
}

export async function destroyPhoto(url: string): Promise<boolean> {
  const ref = parsePhotoUrl(url);
  if (!ref) return false;
  try {
    const result = await configureCloudinary().uploader.destroy(ref.publicId, {
      type: ref.type,
      invalidate: true,
    });
    return result.result === "ok" || result.result === "not found";
  } catch {
    return false;
  }
}

// Tanya Cloudinary langsung (Admin API, kredensial server): apakah foto ada di
// akun kita, kapan diunggah, dan apakah memuat wajah. Satu panggilan untuk semua.
// exists=false hanya bila Cloudinary menjawab 404; galat lain -> null (tak terjangkau).
export type PhotoInspection = {
  exists: boolean;
  createdAt: Date | null;
  hasFace: boolean | null;
} | null;

export async function inspectPhoto(url: string): Promise<PhotoInspection> {
  const ref = parsePhotoUrl(url);
  if (!ref) return { exists: false, createdAt: null, hasFace: null };
  try {
    const res = (await configureCloudinary().api.resource(ref.publicId, {
      type: ref.type,
      faces: true,
    })) as { created_at?: string; faces?: unknown[] };
    const created = res.created_at ? new Date(res.created_at) : null;
    return {
      exists: true,
      createdAt: created && Number.isFinite(created.getTime()) ? created : null,
      hasFace: Array.isArray(res.faces) ? res.faces.length > 0 : null,
    };
  } catch (e) {
    const err = e as { http_code?: number; error?: { http_code?: number } };
    if ((err.error?.http_code ?? err.http_code) === 404) {
      return { exists: false, createdAt: null, hasFace: null };
    }
    return null;
  }
}
