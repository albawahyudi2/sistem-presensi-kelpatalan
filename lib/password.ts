export const MIN_PASSWORD_LENGTH = 8;

export const hasDigit = (s: string) => /\d/.test(s);
export const hasUppercase = (s: string) => /\p{Lu}/u.test(s);
export const hasSpecial = (s: string) => /[^\p{L}\p{N}\s]/u.test(s);

export type PasswordCheck = { ok: true } | { ok: false; message: string };

export function validateNewPassword(
  newPassword: string,
  initialPassword: string,
): PasswordCheck {
  const lower = newPassword.toLowerCase();

  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return {
      ok: false,
      message: `Password baru minimal ${MIN_PASSWORD_LENGTH} karakter.`,
    };
  }
  if (!hasUppercase(newPassword)) {
    return {
      ok: false,
      message: "Password harus memuat minimal 1 huruf kapital.",
    };
  }
  if (!hasDigit(newPassword)) {
    return { ok: false, message: "Password harus memuat minimal 1 angka." };
  }
  if (!hasSpecial(newPassword)) {
    return {
      ok: false,
      message:
        "Password harus memuat minimal 1 karakter khusus, misalnya ! @ # $ %.",
    };
  }
  if (newPassword === initialPassword) {
    return {
      ok: false,
      message: "Password baru tidak boleh sama dengan password awal.",
    };
  }
  if (
    initialPassword.length >= 6 &&
    lower.includes(initialPassword.toLowerCase())
  ) {
    return {
      ok: false,
      message: "Password baru tidak boleh mengandung NIP atau password awal.",
    };
  }
  return { ok: true };
}
