import { describe, expect, it } from "vitest";
import { MIN_PASSWORD_LENGTH, validateNewPassword } from "./password";

describe("validateNewPassword", () => {
  const nip = "198001012005011001";
  const ok = (p: string) => validateNewPassword(p, nip).ok;

  it("batas panjang: 7 karakter ditolak, 8 diterima", () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8);
    expect(ok("Kopi7Ma!")).toBe(true);
    expect(ok("Kopi7M!")).toBe(false);
  });

  it("wajib 1 huruf kapital, 1 angka, dan 1 karakter khusus", () => {
    expect(ok("kopi7manis!")).toBe(false);
    expect(ok("Kopimanis!")).toBe(false);
    expect(ok("Kopi7manis")).toBe(false);
    expect(ok("Kopi7manis!")).toBe(true);
    expect(ok("Kopi 7manis")).toBe(false); // spasi bukan karakter khusus
  });

  it("menolak password sama dengan NIP atau mengandung NIP", () => {
    expect(ok(nip)).toBe(false);
    expect(ok("Xx!" + nip + "y")).toBe(false);
  });

  it("menolak pola sederhana: berulang dan berurutan", () => {
    expect(ok("1111111111")).toBe(false);
    expect(ok("Aaaaaaa1!")).toBe(false);
    expect(ok("1234567890")).toBe(false);
    expect(ok("0987654321")).toBe(false);
    expect(ok("abcdefghijk")).toBe(false);
  });

  it("menolak kata umum dan nama instansi", () => {
    expect(ok("password123")).toBe(false);
    expect(ok("Qwerty12345")).toBe(false);
    expect(ok("PatalanJaya9")).toBe(false);
    expect(ok("Admin12345!")).toBe(false);
  });

  it("menerima password yang wajar", () => {
    expect(ok("Kopi7Manis!2")).toBe(true);
    expect(ok("Sapi-gemuk-sawah9")).toBe(true);
  });

  it("admin (password awal tidak diketahui) tetap divalidasi", () => {
    expect(validateNewPassword("12345678", "").ok).toBe(false);
    expect(validateNewPassword("Abcdef1!", "").ok).toBe(true);
    expect(validateNewPassword("Kopi7Manis!2", "").ok).toBe(true);
  });
});
