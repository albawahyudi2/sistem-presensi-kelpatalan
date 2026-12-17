import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getGpsFix, gpsHelpText, gpsQuality } from "./client-geo";

type Cb = (p: {
  coords: { latitude: number; longitude: number; accuracy: number };
}) => void;
type ErrCb = (e: {
  code: number;
  PERMISSION_DENIED: number;
  TIMEOUT: number;
}) => void;

let success: Cb;
let failure: ErrCb;
const clearWatch = vi.fn();

function emit(accuracy: number) {
  success({ coords: { latitude: -7.9, longitude: 110.3, accuracy } });
}

beforeEach(() => {
  vi.useFakeTimers();
  clearWatch.mockReset();
  vi.stubGlobal("navigator", {
    geolocation: {
      watchPosition: (s: Cb, f: ErrCb) => {
        success = s;
        failure = f;
        return 1;
      },
      clearWatch,
    },
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("gpsQuality", () => {
  it("membedakan GPS baik, lemah, dan perkiraan kasar", () => {
    expect(gpsQuality(25)).toBe("GOOD");
    expect(gpsQuality(100)).toBe("GOOD");
    expect(gpsQuality(350)).toBe("WEAK");
    expect(gpsQuality(2000)).toBe("COARSE");
  });
  it("teks bantuan kasar menyebut Akurasi Lokasi Google", () => {
    expect(gpsHelpText(2000)).toMatch(/Akurasi Lokasi Google/);
    expect(gpsHelpText(300)).toMatch(/tempat terbuka|jendela/);
  });
});

describe("getGpsFix", () => {
  it("tidak memakai lokasi kasar pertama: menunggu dan memakai yang paling akurat", async () => {
    const progress: number[] = [];
    const p = getGpsFix({ onProgress: (f) => progress.push(f.accuracy) });
    emit(2000); // lokasi menara seluler muncul duluan
    emit(400);
    emit(18); // GPS akhirnya terkunci
    await expect(p).resolves.toMatchObject({ accuracy: 18 });
    expect(progress).toEqual([2000, 400, 18]);
    expect(clearWatch).toHaveBeenCalled();
  });

  it("akurasi cukup (≤100 m) diberi waktu singkat untuk membaik lalu dipakai", async () => {
    const p = getGpsFix();
    emit(80);
    await vi.advanceTimersByTimeAsync(5000);
    await expect(p).resolves.toMatchObject({ accuracy: 80 });
  });

  it("batas waktu habis: kembalikan lokasi terbaik walau masih lemah", async () => {
    const p = getGpsFix({ maxWaitMs: 30_000 });
    emit(2000);
    emit(1500);
    await vi.advanceTimersByTimeAsync(30_000);
    await expect(p).resolves.toMatchObject({ accuracy: 1500 });
  });

  it("tanpa lokasi sama sekali sampai batas waktu: galat jelas", async () => {
    const p = getGpsFix({ maxWaitMs: 30_000 });
    const assertion = expect(p).rejects.toThrow(/terlalu lama/);
    await vi.advanceTimersByTimeAsync(30_000);
    await assertion;
  });

  it("izin ditolak langsung menghentikan pencarian", async () => {
    const p = getGpsFix();
    failure({ code: 1, PERMISSION_DENIED: 1, TIMEOUT: 3 });
    await expect(p).rejects.toThrow(/Izin lokasi ditolak/);
    expect(clearWatch).toHaveBeenCalled();
  });
});
