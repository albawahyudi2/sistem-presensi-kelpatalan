import { haversineMeters } from "./geo";
import type { Point } from "./geo";

// Lapisan 1: Impossible Travel. Kecepatan darat realistis maksimum.
export const MAX_TRAVEL_SPEED_KMH = 120;
// Selisih koordinat kecil akibat derau GPS tidak dianggap perpindahan.
export const TRAVEL_SLACK_METERS = 300;

export type Fix = Point & { at: Date };

export type TravelCheck =
  { ok: true } | { ok: false; distanceMeters: number; speedKmh: number };

export function checkImpossibleTravel(
  prev: Fix | null | undefined,
  next: Fix,
): TravelCheck {
  if (!prev) return { ok: true };
  const dtSeconds = Math.abs(next.at.getTime() - prev.at.getTime()) / 1000;
  const distance = haversineMeters(prev, next);
  const allowed = Math.max(
    TRAVEL_SLACK_METERS,
    (MAX_TRAVEL_SPEED_KMH / 3.6) * dtSeconds,
  );
  if (distance <= allowed) return { ok: true };
  const speedKmh = dtSeconds > 0 ? distance / dtSeconds / (1 / 3.6) : Infinity;
  return { ok: false, distanceMeters: distance, speedKmh };
}

// Lapisan 2: akurasi persis 0 m (atau negatif) tidak dihasilkan sensor nyata.
// accuracy null (klien lama) tetap diterima; batas atas 100 m ada di geo.ts.
export function isSuspectAccuracy(accuracy: number | null | undefined) {
  return accuracy != null && accuracy <= 0;
}

// Akurasi sensor GPS asli hampir tidak pernah di bawah beberapa meter.
export const MIN_NATURAL_ACCURACY_M = 3;
export function isTooPerfectAccuracy(accuracy: number | null | undefined) {
  return accuracy != null && accuracy > 0 && accuracy < MIN_NATURAL_ACCURACY_M;
}

export const FLAG_ACCURACY_PERFECT = "ACCURACY_TOO_PERFECT";
export const FLAG_OFFLINE_DELAYED = "OFFLINE_DELAYED";
export const FLAG_NO_FACE = "NO_FACE";
// Presensi offline yang dikirim lebih dari ini setelah dicatat ditandai untuk audit.
export const OFFLINE_DELAY_FLAG_MS = 15 * 60 * 1000;

// COORD_FROZEN dan GPS_STATIC sudah tidak dihasilkan lagi (terbukti menandai
// perangkat sah, mis. iPhone dan posisi Wi-Fi tersimpan); labelnya dipertahankan
// untuk catatan lama.
export const FLAG_LABEL: Record<string, string> = {
  COORD_FROZEN: "Titik sama persis dengan presensi sebelumnya",
  GPS_STATIC: "Titik GPS tidak bergeser sama sekali",
  [FLAG_ACCURACY_PERFECT]: "Akurasi GPS terlalu sempurna",
  [FLAG_NO_FACE]: "Wajah tidak terdeteksi pada foto (pemeriksaan server)",
  [FLAG_OFFLINE_DELAYED]:
    "Dikirim terlambat setelah offline (jam HP tidak terverifikasi)",
};

// Lapisan 6 (arah sebaliknya): satu akun memakai lebih dari satu perangkat
// dalam rentang waktu yang diberikan. Mengembalikan userId -> jumlah perangkat.
export function multiDeviceUsers(
  rows: { userId: string; deviceId: string | null }[],
): Map<string, number> {
  const devices = new Map<string, Set<string>>();
  for (const r of rows) {
    if (!r.deviceId) continue;
    (
      devices.get(r.userId) ?? devices.set(r.userId, new Set()).get(r.userId)!
    ).add(r.deviceId);
  }
  return new Map(
    [...devices].filter(([, d]) => d.size > 1).map(([u, d]) => [u, d.size]),
  );
}

// Lapisan 6: satu perangkat dipakai oleh lebih dari satu pegawai pada hari yang sama.
// Pengenal utama: deviceId acak dari perangkat; cadangan: deviceSignature (kasar).
export function sharedDeviceKeys(
  rows: { userId: string; deviceId: string | null; deviceSignature: string }[],
): Set<string> {
  const users = new Map<string, Set<string>>();
  for (const r of rows) {
    if (!r.deviceId) continue; // tanpa deviceId, signature terlalu kasar untuk dituduhkan
    (
      users.get(r.deviceId) ?? users.set(r.deviceId, new Set()).get(r.deviceId)!
    ).add(r.userId);
  }
  return new Set([...users].filter(([, u]) => u.size > 1).map(([k]) => k));
}
