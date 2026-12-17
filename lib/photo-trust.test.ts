import { describe, expect, it } from "vitest";
import { decidePhotoTrust } from "./photo-trust";

const NOW = new Date("2026-12-17T07:00:00Z");
const MAX = 30 * 60 * 1000;
const ago = (min: number) => new Date(NOW.getTime() - min * 60_000);
const base = { owned: true, now: NOW, maxAgeMs: MAX };

describe("decidePhotoTrust", () => {
  it("URL bukan milik cloud/pegawai ini selalu ditolak", () => {
    expect(
      decidePhotoTrust({
        ...base,
        owned: false,
        info: { exists: true, createdAt: ago(1) },
        urlProof: "OK",
      }),
    ).toBe("NOT_OURS");
  });

  it("Cloudinary mengonfirmasi foto baru: diterima walau tanda tangan URL beda format", () => {
    expect(
      decidePhotoTrust({
        ...base,
        info: { exists: true, createdAt: ago(2) },
        urlProof: "BAD_SIGNATURE",
      }),
    ).toBe("OK");
  });

  it("foto tidak ada di akun Cloudinary kita ditolak", () => {
    expect(
      decidePhotoTrust({
        ...base,
        info: { exists: false, createdAt: null },
        urlProof: "OK",
      }),
    ).toBe("NOT_FOUND");
  });

  it("foto yang diunggah lebih dari 30 menit lalu ditolak", () => {
    expect(
      decidePhotoTrust({
        ...base,
        info: { exists: true, createdAt: ago(45) },
        urlProof: "OK",
      }),
    ).toBe("STALE");
  });

  it("Cloudinary tidak bisa dihubungi: kembali ke pemeriksaan tanda tangan URL", () => {
    expect(decidePhotoTrust({ ...base, info: null, urlProof: "OK" })).toBe(
      "OK",
    );
    expect(
      decidePhotoTrust({ ...base, info: null, urlProof: "BAD_SIGNATURE" }),
    ).toBe("BAD_SIGNATURE");
  });

  it("waktu unggah tak terbaca: pakai hasil tanda tangan URL", () => {
    expect(
      decidePhotoTrust({
        ...base,
        info: { exists: true, createdAt: null },
        urlProof: "STALE",
      }),
    ).toBe("STALE");
  });
});
