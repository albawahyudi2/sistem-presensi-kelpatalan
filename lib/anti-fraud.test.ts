import { describe, expect, it } from "vitest";
import {
  checkImpossibleTravel,
  isSuspectAccuracy,
  isTooPerfectAccuracy,
  multiDeviceUsers,
  sharedDeviceKeys,
} from "./anti-fraud";

const OFFICE = { latitude: -7.9285979, longitude: 110.349427 };
const t = (iso: string) => new Date(`${iso}+07:00`);
// ~1 derajat lintang = 111,19 km
const farNorth = (km: number) => ({
  latitude: OFFICE.latitude + km / 111.19,
  longitude: OFFICE.longitude,
});

describe("checkImpossibleTravel", () => {
  const prev = { ...OFFICE, at: t("2026-11-16T07:40:00") };

  it("tanpa presensi sebelumnya selalu lolos", () => {
    expect(checkImpossibleTravel(null, { ...OFFICE, at: prev.at }).ok).toBe(
      true,
    );
  });
  it("derau GPS kecil pada waktu berdekatan lolos", () => {
    const next = { ...farNorth(0.1), at: t("2026-11-16T07:41:00") };
    expect(checkImpossibleTravel(prev, next).ok).toBe(true);
  });
  it("20 km dalam 30 menit (40 km/jam) lolos", () => {
    const next = { ...farNorth(20), at: t("2026-11-16T08:10:00") };
    expect(checkImpossibleTravel(prev, next).ok).toBe(true);
  });
  it("batas: tepat 120 km/jam lolos, di atasnya ditolak", () => {
    const at = t("2026-11-16T08:40:00"); // 1 jam
    expect(checkImpossibleTravel(prev, { ...farNorth(119), at }).ok).toBe(true);
    const r = checkImpossibleTravel(prev, { ...farNorth(125), at });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Math.round(r.speedKmh)).toBe(125);
  });
  it("teleportasi 50 km dalam 5 menit ditolak", () => {
    const next = { ...farNorth(50), at: t("2026-11-16T07:45:00") };
    expect(checkImpossibleTravel(prev, next).ok).toBe(false);
  });
  it("waktu sama tetapi jauh ditolak, tanpa pembagian nol", () => {
    const r = checkImpossibleTravel(prev, { ...farNorth(5), at: prev.at });
    expect(r.ok).toBe(false);
  });
  it("hari berbeda dengan jarak jauh tetap wajar", () => {
    const next = { ...farNorth(40), at: t("2026-11-17T07:40:00") };
    expect(checkImpossibleTravel(prev, next).ok).toBe(true);
  });
});

describe("isSuspectAccuracy", () => {
  it("0 dan negatif mencurigakan; null dan nilai wajar tidak", () => {
    expect(isSuspectAccuracy(0)).toBe(true);
    expect(isSuspectAccuracy(-1)).toBe(true);
    expect(isSuspectAccuracy(0.5)).toBe(false);
    expect(isSuspectAccuracy(15)).toBe(false);
    expect(isSuspectAccuracy(null)).toBe(false);
  });
});

describe("sharedDeviceKeys", () => {
  it("satu deviceId dipakai dua pegawai ditandai", () => {
    const s = sharedDeviceKeys([
      { userId: "a", deviceId: "D1", deviceSignature: "x" },
      { userId: "b", deviceId: "D1", deviceSignature: "x" },
      { userId: "c", deviceId: "D2", deviceSignature: "x" },
    ]);
    expect([...s]).toEqual(["D1"]);
  });
  it("pegawai yang sama berulang tidak ditandai", () => {
    const s = sharedDeviceKeys([
      { userId: "a", deviceId: "D1", deviceSignature: "x" },
      { userId: "a", deviceId: "D1", deviceSignature: "x" },
    ]);
    expect(s.size).toBe(0);
  });
  it("tanpa deviceId tidak dituduh (signature terlalu kasar)", () => {
    const s = sharedDeviceKeys([
      { userId: "a", deviceId: null, deviceSignature: "same" },
      { userId: "b", deviceId: null, deviceSignature: "same" },
    ]);
    expect(s.size).toBe(0);
  });
});

describe("akurasi terlalu sempurna", () => {
  it("menandai akurasi di bawah 3 m tetapi bukan 0 atau null", () => {
    expect(isTooPerfectAccuracy(0.01)).toBe(true);
    expect(isTooPerfectAccuracy(2.9)).toBe(true);
    expect(isTooPerfectAccuracy(3)).toBe(false);
    expect(isTooPerfectAccuracy(12)).toBe(false);
    expect(isTooPerfectAccuracy(0)).toBe(false);
    expect(isTooPerfectAccuracy(null)).toBe(false);
  });
});

describe("multiDeviceUsers", () => {
  it("menghitung akun dengan lebih dari satu perangkat", () => {
    const m = multiDeviceUsers([
      { userId: "a", deviceId: "d1" },
      { userId: "a", deviceId: "d2" },
      { userId: "b", deviceId: "d1" },
      { userId: "b", deviceId: "d1" },
      { userId: "c", deviceId: null },
      { userId: "c", deviceId: "d9" },
    ]);
    expect(m.get("a")).toBe(2);
    expect(m.has("b")).toBe(false);
    expect(m.has("c")).toBe(false);
  });
});
