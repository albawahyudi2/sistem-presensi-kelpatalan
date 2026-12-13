export const MAX_FAILED_ATTEMPTS = 10;
export const IP_CAPTCHA_AFTER = 10;
export const IP_BLOCK_AFTER = 200;
export const WINDOW_MINUTES = 15;

const WINDOW_MS = WINDOW_MINUTES * 60 * 1000;

export type LockState =
  { locked: false } | { locked: true; retryAfterSeconds: number };

export function evaluateLock(
  failedAt: Date[],
  now: Date,
  max: number = MAX_FAILED_ATTEMPTS,
): LockState {
  const windowStart = now.getTime() - WINDOW_MS;
  const recent = failedAt
    .map((d) => d.getTime())
    .filter((t) => t > windowStart && t <= now.getTime())
    .sort((a, b) => a - b);

  if (recent.length < max) return { locked: false };

  const unlockAt = recent[recent.length - max] + WINDOW_MS;
  return {
    locked: true,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((unlockAt - now.getTime()) / 1000),
    ),
  };
}

export type IpDecision = "allow" | "captcha" | "block";

// Per-IP: jangan memblokir IP yang dipakai bersama seluruh kantor. Setelah beberapa
// kegagalan cukup minta CAPTCHA; blokir total hanya untuk banjir percobaan.
export function ipDecision(
  failureCount: number,
  captchaEnabled: boolean,
): IpDecision {
  if (failureCount >= IP_BLOCK_AFTER) return "block";
  if (captchaEnabled && failureCount >= IP_CAPTCHA_AFTER) return "captcha";
  return "allow";
}
