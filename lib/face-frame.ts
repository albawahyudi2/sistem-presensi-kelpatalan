// Logika murni untuk menilai apakah wajah sudah berada pas di bingkai kamera.
// Dipisahkan dari MediaPipe agar mudah diuji.
export type FaceBox = { x: number; y: number; width: number; height: number };

export type FrameVerdict =
  "NONE" | "MULTIPLE" | "TOO_FAR" | "TOO_CLOSE" | "OFF_CENTER" | "OK";

// Wajah dinilai pada bingkai video asli. Pusat wajah harus di tengah, dan lebarnya
// 25%-80% lebar bingkai. Area tengah dipakai karena tampilan memotong tepi (object-cover).
export function judgeFace(
  boxes: FaceBox[],
  videoWidth: number,
  videoHeight: number,
): FrameVerdict {
  if (boxes.length === 0) return "NONE";
  if (boxes.length > 1) return "MULTIPLE";
  const b = boxes[0];
  const ratio = b.width / videoWidth;
  if (ratio < 0.25) return "TOO_FAR";
  if (ratio > 0.8) return "TOO_CLOSE";
  const cx = (b.x + b.width / 2) / videoWidth;
  const cy = (b.y + b.height / 2) / videoHeight;
  if (cx < 0.3 || cx > 0.7 || cy < 0.25 || cy > 0.75) return "OFF_CENTER";
  return "OK";
}

export const VERDICT_HINT: Record<FrameVerdict, string> = {
  NONE: "Wajah belum terlihat. Hadapkan wajah ke kamera.",
  MULTIPLE: "Terdeteksi lebih dari satu wajah. Pastikan hanya Anda.",
  TOO_FAR: "Dekatkan wajah ke kamera.",
  TOO_CLOSE: "Jauhkan sedikit HP dari wajah.",
  OFF_CENTER: "Geser wajah ke tengah bingkai.",
  OK: "Wajah sudah pas. Silakan tekan Ambil Foto.",
};
