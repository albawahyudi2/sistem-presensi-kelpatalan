import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Sumber eksternal yang dipakai aplikasi: ubin peta OpenStreetMap, unggah foto ke
// Cloudinary, foto dari Cloudinary, dan CAPTCHA Cloudflare Turnstile.
const csp = [
  "default-src 'self'",
  // 'wasm-unsafe-eval' untuk deteksi wajah (WebAssembly); 'unsafe-eval' hanya saat dev.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""} https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://res.cloudinary.com",
  "connect-src 'self' https://api.cloudinary.com https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com",
  "media-src 'self' blob: mediastream:",
  "worker-src 'self' blob:",
  "font-src 'self' data:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), geolocation=(self), microphone=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  // Diuji di Chrome nyata (login, presensi dengan kamera, deteksi wajah WASM, peta,
  // unggah Cloudinary, seluruh halaman admin): tanpa pelanggaran.
  { key: "Content-Security-Policy", value: csp },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Demo lewat Cloudflare Tunnel: tanpa ini `next dev` memblokir skrip dari domain
  // tunnel sehingga halaman tidak aktif (tombol menu tidak bisa diklik).
  allowedDevOrigins: ["*.trycloudflare.com"],
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Model & runtime deteksi wajah: berkas statis, cukup diunduh sekali per HP.
        source: "/mediapipe/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          { key: "Service-Worker-Allowed", value: "/" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
