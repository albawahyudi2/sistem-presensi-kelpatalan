import type { PhotoProof } from "./cloudinary";

// Data foto menurut Cloudinary (Admin API, kredensial server). null = Cloudinary
// tidak dapat dihubungi saat itu.
export type UploadedPhotoInfo = {
  exists: boolean;
  createdAt: Date | null;
} | null;

export type PhotoVerdict =
  | "OK"
  | "NOT_OURS" // URL bukan dari cloud kita / folder pegawai ini
  | "NOT_FOUND" // tidak ada di akun Cloudinary kita
  | "STALE" // diunggah terlalu lama
  | "BAD_SIGNATURE"; // tanda tangan URL tidak cocok (hanya saat Cloudinary tak terjangkau)

// Bukti foto sah: utamanya konfirmasi langsung dari Cloudinary (foto benar ada di
// akun kita dan baru diunggah). Tidak bergantung pada format tanda tangan URL,
// yang berbeda antar akun/API key. Tanda tangan URL hanya jadi cadangan bila
// Cloudinary tidak dapat dihubungi.
export function decidePhotoTrust(i: {
  owned: boolean;
  info: UploadedPhotoInfo;
  urlProof: PhotoProof;
  now: Date;
  maxAgeMs: number;
}): PhotoVerdict {
  if (!i.owned) return "NOT_OURS";
  if (i.info) {
    if (!i.info.exists) return "NOT_FOUND";
    const created = i.info.createdAt?.getTime();
    if (created != null && Number.isFinite(created)) {
      return Math.abs(i.now.getTime() - created) <= i.maxAgeMs ? "OK" : "STALE";
    }
  }
  return i.urlProof;
}
