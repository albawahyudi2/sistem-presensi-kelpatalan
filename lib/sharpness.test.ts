import { describe, expect, it } from "vitest";
import { laplacianVariance } from "./sharpness";

const W = 64;
const H = 64;
// Pola kotak-kotak tajam, lalu versi buramnya (rata-rata 3x3 berulang).
const sharp = Array.from({ length: W * H }, (_, i) =>
  (Math.floor((i % W) / 4) + Math.floor(i / W / 4)) % 2 ? 230 : 25,
);
function blur(src: number[]): number[] {
  const out = [...src];
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      let t = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) t += src[(y + dy) * W + x + dx];
      out[y * W + x] = t / 9;
    }
  return out;
}

describe("laplacianVariance", () => {
  it("citra tajam bernilai jauh lebih tinggi dari yang buram", () => {
    const s = laplacianVariance(sharp, W, H);
    const b1 = laplacianVariance(blur(sharp), W, H);
    const b3 = laplacianVariance(blur(blur(blur(sharp))), W, H);
    expect(s).toBeGreaterThan(b1);
    expect(b1).toBeGreaterThan(b3);
  });
  it("citra rata bernilai 0 dan citra kecil tidak error", () => {
    expect(laplacianVariance(new Array(W * H).fill(100), W, H)).toBe(0);
    expect(laplacianVariance([1, 2], 2, 1)).toBe(0);
  });
});
