export const MIN_PASSWORD_LENGTH = 8;

export const hasDigit = (s: string) => /\d/.test(s);
export const hasUppercase = (s: string) => /\p{Lu}/u.test(s);
export const hasSpecial = (s: string) => /[^\p{L}\p{N}\s]/u.test(s);

export type PasswordCheck = { ok: true } | { ok: false; message: string };

const COMMON_FRAGMENTS = [
  "password",
  "passw0rd",
  "qwerty",
  "asdfgh",
  "zxcvbn",
  "iloveyou",
  "letmein",
  "welcome",
  "admin",
  "12345",
  "54321",
  "patalan",
  "kelurahan",
  "presensi",
  "bantul",
];

function isSequential(s: string): boolean {
  if (s.length < 2) return false;
  const step = s.charCodeAt(1) - s.charCodeAt(0);
  if (Math.abs(step) !== 1) return false;
  for (let i = 1; i < s.length; i++) {
    if (s.charCodeAt(i) - s.charCodeAt(i - 1) !== step) return false;
  }
  return true;
}

export function isWeakPattern(password: string): boolean {
  const lower = password.toLowerCase();
  return (
    new Set(lower).size < 4 ||
    isSequential(lower) ||
    COMMON_FRAGMENTS.some((w) => lower.includes(w))
  );
}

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
  if (new Set(lower).size < 4 || isSequential(lower)) {
    return {
      ok: false,
      message:
        "Password terlalu mudah ditebak (karakter berulang atau berurutan).",
    };
  }
  if (COMMON_FRAGMENTS.some((w) => lower.includes(w))) {
    return {
      ok: false,
      message:
        "Password terlalu umum. Gunakan kombinasi yang tidak mudah ditebak.",
    };
  }
  return { ok: true };
}
