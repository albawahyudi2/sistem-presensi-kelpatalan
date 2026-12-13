import { describe, expect, it } from "vitest";
import { evaluateLock, ipDecision } from "./rate-limit";

const now = new Date("2026-11-16T01:00:00Z");
const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000);

describe("evaluateLock", () => {
  it("tidak terkunci bila gagal kurang dari 10", () => {
    const r = evaluateLock([1, 2, 3, 4, 5, 6, 7, 8, 9].map(minutesAgo), now);
    expect(r.locked).toBe(false);
  });

  it("terkunci pada 10 kegagalan dalam 15 menit", () => {
    const r = evaluateLock(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(minutesAgo),
      now,
    );
    expect(r.locked).toBe(true);
  });

  it("kegagalan di luar jendela 15 menit tidak dihitung", () => {
    const r = evaluateLock(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 16].map(minutesAgo),
      now,
    );
    expect(r.locked).toBe(false);
  });

  it("retryAfter mengikuti kegagalan ke-10 terbaru dalam jendela", () => {
    const r = evaluateLock(
      [14, 13, 12, 11, 10, 8, 5, 3, 2, 1].map(minutesAgo),
      now,
    );
    expect(r).toEqual({ locked: true, retryAfterSeconds: 60 });
  });

  it("daftar kosong tidak terkunci", () => {
    expect(evaluateLock([], now).locked).toBe(false);
  });
});

describe("ipDecision (per-IP tidak memblokir kantor yang berbagi IP)", () => {
  it("di bawah ambang selalu diizinkan", () => {
    expect(ipDecision(0, true)).toBe("allow");
    expect(ipDecision(9, true)).toBe("allow");
  });
  it("10 gagal: wajib CAPTCHA bila tersedia, bukan blokir", () => {
    expect(ipDecision(10, true)).toBe("captcha");
    expect(ipDecision(150, true)).toBe("captcha");
  });
  it("tanpa CAPTCHA terkonfigurasi: tetap diizinkan sampai banjir", () => {
    expect(ipDecision(10, false)).toBe("allow");
    expect(ipDecision(199, false)).toBe("allow");
  });
  it("banjir 200 gagal: blokir sementara", () => {
    expect(ipDecision(200, true)).toBe("block");
    expect(ipDecision(200, false)).toBe("block");
  });
});
