// Menyalin runtime WebAssembly MediaPipe ke public/ agar dilayani dari domain sendiri
// (tanpa CDN luar). Dipanggil otomatis oleh `postinstall`.
import { cpSync, existsSync, mkdirSync } from "node:fs";

const src = "node_modules/@mediapipe/tasks-vision/wasm";
const dest = "public/mediapipe/wasm";
if (!existsSync(src)) {
  console.warn("[mediapipe] paket belum terpasang, lewati penyalinan.");
  process.exit(0);
}
mkdirSync(dest, { recursive: true });
for (const f of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  cpSync(`${src}/${f}`, `${dest}/${f}`);
}
console.log("[mediapipe] runtime disalin ke", dest);
