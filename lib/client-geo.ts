import { MAX_GPS_ACCURACY_M } from "./geo";

export type GpsFix = { latitude: number; longitude: number; accuracy: number };

// HP murah sering memberi lokasi kasar dari menara seluler (±1–3 km) lebih dulu,
// baru GPS asli terkunci 10–40 detik kemudian. Karena itu lokasi dipantau
// (watchPosition) dan yang paling akurat dipakai, bukan lokasi pertama.
export const GPS_TARGET_ACCURACY_M = 25; // cukup bagus: langsung selesai
export const GPS_SETTLE_MS = 4000; // sudah ≤100 m: beri waktu singkat untuk membaik
export const GPS_MAX_WAIT_MS = 30_000;
export const COARSE_ACCURACY_M = 1000;

export type GpsQuality = "GOOD" | "WEAK" | "COARSE";

export function gpsQuality(accuracy: number): GpsQuality {
  if (accuracy <= MAX_GPS_ACCURACY_M) return "GOOD";
  return accuracy >= COARSE_ACCURACY_M ? "COARSE" : "WEAK";
}

// Petunjuk untuk pegawai (bahasa sederhana, langkah bernomor). Ditampilkan dengan
// white-space: pre-line agar setiap langkah di baris sendiri.
export function gpsHelpText(accuracy: number): string {
  const acc = Math.round(accuracy);
  if (gpsQuality(accuracy) === "COARSE") {
    return [
      `Lokasi HP masih perkiraan kasar (±${acc} m), belum memakai GPS.`,
      '1. Buka Pengaturan HP → Lokasi → Layanan lokasi → nyalakan "Akurasi Lokasi Google".',
      "2. Nyalakan Wi-Fi (tidak perlu tersambung ke jaringan).",
      "3. Keluar ruangan atau berdiri dekat jendela, lalu tekan Coba lagi.",
    ].join("\n");
  }
  return [
    `Sinyal GPS lemah (±${acc} m, perlu ±${MAX_GPS_ACCURACY_M} m atau lebih baik).`,
    "Pindah ke tempat terbuka atau dekat jendela, tunggu sebentar, lalu tekan Coba lagi.",
  ].join("\n");
}

export function getGpsFix(
  opts: {
    onProgress?: (best: GpsFix) => void;
    maxWaitMs?: number;
  } = {},
): Promise<GpsFix> {
  const maxWaitMs = opts.maxWaitMs ?? GPS_MAX_WAIT_MS;
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Perangkat tidak mendukung GPS."));
      return;
    }
    let best: GpsFix | null = null;
    let done = false;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    // Dideklarasikan sebelum diisi agar finish() aman dipanggil kapan pun,
    // termasuk bila peramban memanggil callback lokasi secara sinkron.
    // eslint-disable-next-line prefer-const
    let deadline: ReturnType<typeof setTimeout> | undefined;
    // eslint-disable-next-line prefer-const
    let watchId: number | undefined;

    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      clearTimeout(settleTimer);
      clearTimeout(deadline);
      if (watchId !== undefined) navigator.geolocation.clearWatch(watchId);
      fn();
    };

    watchId = navigator.geolocation.watchPosition(
      (p) => {
        const fix = {
          latitude: p.coords.latitude,
          longitude: p.coords.longitude,
          accuracy: p.coords.accuracy,
        };
        if (!best || fix.accuracy < best.accuracy) best = fix;
        opts.onProgress?.(best);
        const current = best;
        if (current.accuracy <= GPS_TARGET_ACCURACY_M) {
          finish(() => resolve(current));
        } else if (current.accuracy <= MAX_GPS_ACCURACY_M && !settleTimer) {
          settleTimer = setTimeout(
            () => finish(() => resolve(best ?? current)),
            GPS_SETTLE_MS,
          );
        }
      },
      (e) => {
        if (e.code === e.PERMISSION_DENIED) {
          finish(() =>
            reject(
              new Error(
                "Izin lokasi ditolak. Aktifkan izin lokasi untuk aplikasi ini di pengaturan peramban.",
              ),
            ),
          );
        }
        // Galat lain (sinyal belum ada / batas waktu internal): terus menunggu
        // sampai tenggat; HP murah sering butuh beberapa kali percobaan.
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: maxWaitMs },
    );

    if (done) {
      // Lokasi sudah didapat secara sinkron: hentikan pemantauan yang baru dibuat.
      navigator.geolocation.clearWatch(watchId);
      return;
    }
    deadline = setTimeout(() => {
      finish(() =>
        best
          ? resolve(best)
          : reject(
              new Error(
                "GPS terlalu lama merespons. Pastikan Lokasi HP aktif, keluar ruangan atau dekat jendela, lalu coba lagi.",
              ),
            ),
      );
    }, maxWaitMs);
  });
}
