// Ukuran ketajaman foto: variansi Laplacian pada citra abu-abu berukuran tetap.
// Foto buram (HP bergetar, fokus meleset) menghasilkan nilai rendah.
// Lebar kecil meredam derau sensor (foto gelap berderau terlihat 'tajam' pada
// resolusi tinggi), sehingga blur gerak tetap terdeteksi.
export const SHARPNESS_WIDTH = 120;

export function laplacianVariance(
  gray: ArrayLike<number>,
  width: number,
  height: number,
): number {
  if (width < 3 || height < 3) return 0;
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const lap =
        4 * gray[i] -
        gray[i - 1] -
        gray[i + 1] -
        gray[i - width] -
        gray[i + width];
      sum += lap;
      sumSq += lap * lap;
      n++;
    }
  }
  const mean = sum / n;
  return sumSq / n - mean * mean;
}

// Mengubah RGBA (ImageData) menjadi abu-abu.
export function toGray(rgba: ArrayLike<number>): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba.length / 4);
  for (let i = 0; i < out.length; i++) {
    out[i] =
      0.299 * rgba[i * 4] + 0.587 * rgba[i * 4 + 1] + 0.114 * rgba[i * 4 + 2];
  }
  return out;
}
