import { describe, expect, it } from "vitest";
import { judgeFace } from "./face-frame";

const W = 720;
const H = 1280;
const box = (cx: number, cy: number, w: number) => ({
  x: cx * W - w / 2,
  y: cy * H - w / 2,
  width: w,
  height: w,
});

describe("judgeFace", () => {
  it("OK untuk wajah di tengah dengan ukuran wajar", () => {
    expect(judgeFace([box(0.5, 0.45, 300)], W, H)).toBe("OK");
  });
  it("NONE bila tidak ada wajah", () => {
    expect(judgeFace([], W, H)).toBe("NONE");
  });
  it("MULTIPLE bila lebih dari satu wajah", () => {
    expect(judgeFace([box(0.5, 0.5, 300), box(0.3, 0.5, 300)], W, H)).toBe(
      "MULTIPLE",
    );
  });
  it("TOO_FAR dan TOO_CLOSE menurut lebar wajah", () => {
    expect(judgeFace([box(0.5, 0.5, 100)], W, H)).toBe("TOO_FAR");
    expect(judgeFace([box(0.5, 0.5, 650)], W, H)).toBe("TOO_CLOSE");
  });
  it("OFF_CENTER bila pusat wajah jauh dari tengah", () => {
    expect(judgeFace([box(0.9, 0.5, 300)], W, H)).toBe("OFF_CENTER");
    expect(judgeFace([box(0.5, 0.9, 300)], W, H)).toBe("OFF_CENTER");
  });
});
