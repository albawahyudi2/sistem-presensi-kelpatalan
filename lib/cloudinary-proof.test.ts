import { describe, expect, it } from "vitest";
import {
  checkPhotoProof,
  expectedSignature,
  parsePhotoUrl,
  PHOTO_MAX_AGE_MS,
} from "./cloudinary";

const SECRET = "rahasia-uji";
const NOW = new Date("2026-11-19T05:00:00Z");
const epoch = (d: Date) => Math.floor(d.getTime() / 1000);

function url(version: number, sig?: string) {
  const bare = `https://res.cloudinary.com/demo/image/authenticated/s--XXXXXXXX--/v${version}/presensi/u1/abc.webp`;
  const s = sig ?? expectedSignature(parsePhotoUrl(bare)!, SECRET);
  return bare.replace("XXXXXXXX", s);
}

describe("checkPhotoProof", () => {
  it("foto bertanda tangan sah dan baru diterima", () => {
    expect(checkPhotoProof(url(epoch(NOW) - 30), SECRET, NOW)).toBe("OK");
  });
  it("tanda tangan dipalsukan ditolak", () => {
    expect(checkPhotoProof(url(epoch(NOW), "AAAAAAAA"), SECRET, NOW)).toBe(
      "BAD_SIGNATURE",
    );
  });
  it("tanda tangan dengan rahasia lain ditolak", () => {
    expect(checkPhotoProof(url(epoch(NOW)), "rahasia-lain", NOW)).toBe(
      "BAD_SIGNATURE",
    );
  });
  it("URL tanpa tanda tangan ditolak", () => {
    const bare = `https://res.cloudinary.com/demo/image/authenticated/v${epoch(NOW)}/presensi/u1/abc.webp`;
    expect(checkPhotoProof(bare, SECRET, NOW)).toBe("BAD_SIGNATURE");
  });
  it("foto lama ditolak, batas 30 menit", () => {
    const limit = PHOTO_MAX_AGE_MS / 1000;
    expect(checkPhotoProof(url(epoch(NOW) - limit + 5), SECRET, NOW)).toBe(
      "OK",
    );
    expect(checkPhotoProof(url(epoch(NOW) - limit - 60), SECRET, NOW)).toBe(
      "STALE",
    );
  });
});
