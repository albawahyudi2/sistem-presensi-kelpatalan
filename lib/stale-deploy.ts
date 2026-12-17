// Setiap deploy baru mengganti ID Server Action. Halaman yang masih terbuka dari
// versi lama (mis. tab lama atau peramban dalam WhatsApp) lalu memanggil ID yang
// sudah tidak ada: Next.js melempar "Failed to find Server Action". Satu kali muat
// ulang memulihkannya, jadi galat ini diperlakukan sebagai jalur muat ulang.
export const STALE_DEPLOY_MESSAGE =
  "Aplikasi baru saja diperbarui. Halaman dimuat ulang, lalu ulangi langkah Anda.";

const RELOAD_KEY = "presensi.staleReloadAt";
const RELOAD_COOLDOWN_MS = 30_000;

export function isStaleDeployError(e: unknown): boolean {
  const message = e instanceof Error ? e.message : String(e ?? "");
  return /failed to find server action|server action .{0,80}was not found/i.test(
    message,
  );
}

// Muat ulang sekali; jeda 30 detik mencegah perulangan bila masalahnya bukan versi.
export function reloadForUpdate(delayMs = 0): void {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < RELOAD_COOLDOWN_MS) return;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // sessionStorage tidak tersedia: tetap muat ulang sekali
  }
  setTimeout(() => window.location.reload(), delayMs);
}

// Bila `e` galat versi lama: jadwalkan muat ulang dan kembalikan pesan ramah.
export function staleDeployNotice(e: unknown): string | null {
  if (!isStaleDeployError(e)) return null;
  reloadForUpdate(1800);
  return STALE_DEPLOY_MESSAGE;
}
