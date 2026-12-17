import { describe, expect, it } from "vitest";
import {
  BAD_STREAK_TO_RESTART,
  MAX_AUTO_RESTARTS,
  frameStats,
  isBlackFrame,
  judgeCameraHealth,
  restartDelayMs,
  shouldRestart,
} from "./camera-health";

// Piksel RGBA berulang dengan warna yang sama.
function pixels(rgb: [number, number, number][], repeat = 1) {
  const out: number[] = [];
  for (let i = 0; i < repeat; i++)
    for (const [r, g, b] of rgb) out.push(r, g, b, 255);
  return new Uint8ClampedArray(out);
}

const healthy = {
  trackEnded: false,
  hasSize: true,
  playing: true,
  advanced: true,
  stats: { mean: 120, range: 180 },
};

describe("frameStats / isBlackFrame", () => {
  it("bingkai hitam rata dikenali", () => {
    const s = frameStats(pixels([[0, 0, 0]], 50));
    expect(s.mean).toBe(0);
    expect(isBlackFrame(s)).toBe(true);
  });

  it("ruangan gelap tapi bergambar (ada derau) tidak dianggap hitam", () => {
    const s = frameStats(
      pixels(
        [
          [2, 2, 2],
          [30, 30, 30],
        ],
        25,
      ),
    );
    expect(isBlackFrame(s)).toBe(false);
  });

  it("wajah normal tidak dianggap hitam", () => {
    const s = frameStats(
      pixels(
        [
          [200, 160, 140],
          [60, 40, 30],
        ],
        25,
      ),
    );
    expect(isBlackFrame(s)).toBe(false);
  });
});

describe("judgeCameraHealth", () => {
  it("kamera sehat", () => {
    expect(judgeCameraHealth(healthy)).toBe("ok");
  });
  it("track berakhir (mis. HP ganti aplikasi) didahulukan", () => {
    expect(judgeCameraHealth({ ...healthy, trackEnded: true })).toBe("ended");
  });
  it("video dijeda menunggu ketukan, bukan alasan restart", () => {
    expect(judgeCameraHealth({ ...healthy, playing: false })).toBe("paused");
  });
  it("belum ada ukuran video", () => {
    expect(judgeCameraHealth({ ...healthy, hasSize: false })).toBe("no-video");
  });
  it("gambar beku", () => {
    expect(judgeCameraHealth({ ...healthy, advanced: false })).toBe("frozen");
  });
  it("layar hitam", () => {
    expect(
      judgeCameraHealth({ ...healthy, stats: { mean: 0, range: 0 } }),
    ).toBe("black");
  });
  it("bingkai tak bisa dibaca tidak dianggap rusak", () => {
    expect(judgeCameraHealth({ ...healthy, stats: null })).toBe("ok");
  });
});

describe("shouldRestart", () => {
  it("track berakhir langsung disambung ulang", () => {
    expect(shouldRestart("ended", 1, 0)).toBe(true);
  });
  it("masalah lain butuh beberapa pemeriksaan berturut-turut", () => {
    expect(shouldRestart("black", BAD_STREAK_TO_RESTART - 1, 0)).toBe(false);
    expect(shouldRestart("black", BAD_STREAK_TO_RESTART, 0)).toBe(true);
    expect(shouldRestart("frozen", BAD_STREAK_TO_RESTART, 0)).toBe(true);
  });
  it("jeda/ok tidak pernah memicu restart", () => {
    expect(shouldRestart("paused", 99, 0)).toBe(false);
    expect(shouldRestart("ok", 99, 0)).toBe(false);
  });
  it("berhenti setelah batas percobaan otomatis", () => {
    expect(shouldRestart("ended", 1, MAX_AUTO_RESTARTS)).toBe(false);
  });
  it("jeda bertambah tiap percobaan", () => {
    expect(restartDelayMs(1)).toBeGreaterThan(restartDelayMs(0));
  });
});
