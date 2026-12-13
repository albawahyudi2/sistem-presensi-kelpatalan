import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { turnstileEnabled, verifyTurnstile } from "./turnstile";

beforeEach(() => {
  process.env.TURNSTILE_SECRET_KEY = "rahasia-uji";
  process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = "kunci-uji";
});
afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.TURNSTILE_SECRET_KEY;
  delete process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
});

describe("turnstile", () => {
  it("aktif hanya bila kedua kunci diatur", () => {
    expect(turnstileEnabled()).toBe(true);
    delete process.env.TURNSTILE_SECRET_KEY;
    expect(turnstileEnabled()).toBe(false);
  });

  it("token kosong atau tanpa secret ditolak tanpa memanggil jaringan", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(await verifyTurnstile("", "1.1.1.1")).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it("menerima bila Cloudflare menjawab success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ json: async () => ({ success: true }) })),
    );
    expect(await verifyTurnstile("token", "1.1.1.1")).toBe(true);
  });

  it("menolak bila gagal atau jaringan error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ json: async () => ({ success: false }) })),
    );
    expect(await verifyTurnstile("token", null)).toBe(false);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );
    expect(await verifyTurnstile("token", null)).toBe(false);
  });
});
