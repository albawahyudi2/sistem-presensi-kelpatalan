// Penilaian kesehatan kamera selama layar foto terbuka. Dipakai untuk menyambung
// ulang kamera otomatis bila aliran berhenti, gambar beku, atau layar hitam
// (umum di iPhone setelah berpindah aplikasi atau saat kamera direbut aplikasi lain).

export type FrameStats = { mean: number; range: number };

export type CameraHealth =
  | "ok"
  | "ended" // track kamera dimatikan sistem
  | "paused" // video menunggu ketukan (pemutaran otomatis ditolak)
  | "no-video" // aliran ada tapi belum menghasilkan ukuran gambar
  | "frozen" // gambar tidak bergerak
  | "black"; // bingkai hitam rata

// Pemeriksaan tiap 1 detik; masalah selain "ended" harus terulang 3x (±3 detik)
// agar kamera yang baru menyala atau satu bingkai gelap tidak langsung di-restart.
export const HEALTH_INTERVAL_MS = 1000;
export const BAD_STREAK_TO_RESTART = 3;
export const MAX_AUTO_RESTARTS = 2;

// Rata-rata kecerahan (luma) dan rentang terang-gelap dari data RGBA kecil.
export function frameStats(data: Uint8ClampedArray): FrameStats {
  let sum = 0;
  let min = 255;
  let max = 0;
  let n = 0;
  for (let i = 0; i + 3 < data.length; i += 4) {
    const y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    sum += y;
    if (y < min) min = y;
    if (y > max) max = y;
    n++;
  }
  if (n === 0) return { mean: 0, range: 0 };
  return { mean: sum / n, range: max - min };
}

// Hitam rata: sangat gelap DAN nyaris tanpa variasi. Ruangan gelap sungguhan
// masih punya derau sensor, jadi tidak ikut tertandai.
export function isBlackFrame(s: FrameStats): boolean {
  return s.mean < 8 && s.range < 6;
}

export function judgeCameraHealth(i: {
  trackEnded: boolean;
  hasSize: boolean;
  playing: boolean;
  advanced: boolean;
  stats: FrameStats | null;
}): CameraHealth {
  if (i.trackEnded) return "ended";
  if (!i.playing) return "paused";
  if (!i.hasSize) return "no-video";
  if (!i.advanced) return "frozen";
  if (i.stats && isBlackFrame(i.stats)) return "black";
  return "ok";
}

export function shouldRestart(
  health: CameraHealth,
  streak: number,
  restartsSoFar: number,
): boolean {
  if (restartsSoFar >= MAX_AUTO_RESTARTS) return false;
  if (health === "ok" || health === "paused") return false;
  if (health === "ended") return true;
  return streak >= BAD_STREAK_TO_RESTART;
}

// Jeda sebelum menyambung ulang: 0,6 detik lalu 1,5 detik (beri waktu kamera lepas).
export function restartDelayMs(attempt: number): number {
  return attempt === 0 ? 600 : 1500;
}
