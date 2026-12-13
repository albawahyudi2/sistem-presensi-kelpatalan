// Membuat ikon PWA dari public/logo-kelurahan.png.
// Pakai: ganti berkas public/logo-kelurahan.png dengan logo resmi (PNG, idealnya >= 512 px,
// latar transparan), lalu jalankan: npm run icons
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const SRC = "public/logo-kelurahan.png";
const OUT = "public/icons";
await mkdir(OUT, { recursive: true });

// Logo diletakkan di atas latar putih dengan jarak tepi agar tidak terpotong.
async function icon(size, padding, file) {
  const inner = Math.round(size * (1 - padding * 2));
  const logo = await sharp(SRC)
    .resize(inner, inner, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .toBuffer();
  await sharp({
    create: { width: size, height: size, channels: 4, background: "#ffffff" },
  })
    .composite([{ input: logo, gravity: "center" }])
    .png()
    .toFile(`${OUT}/${file}`);
  console.log("dibuat", `${OUT}/${file}`);
}

await icon(192, 0.1, "icon-192.png");
await icon(512, 0.1, "icon-512.png");
await icon(512, 0.2, "icon-maskable-512.png"); // zona aman maskable
await icon(180, 0.1, "apple-touch-icon.png");
