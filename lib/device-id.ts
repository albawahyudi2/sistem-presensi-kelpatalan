// Pengenal perangkat acak yang disimpan di peramban (bukan data pribadi).
// Hilang bila pengguna menghapus data situs; dipakai hanya sebagai petunjuk audit.
const KEY = "presensi.deviceId";

export function getDeviceId(): string | null {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}
