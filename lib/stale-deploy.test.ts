import { describe, expect, it } from "vitest";
import { isStaleDeployError, staleDeployNotice } from "./stale-deploy";

describe("isStaleDeployError", () => {
  it("mengenali pesan galat Server Action dari versi lama", () => {
    const e = new Error(
      'Server Action "4012d1deca5562eacc651607f77fae2fe12521e5a4" was not found on the server. Read more: https://nextjs.org/docs/messages/failed-to-find-server-action',
    );
    expect(isStaleDeployError(e)).toBe(true);
    expect(isStaleDeployError(new Error("Failed to find Server Action"))).toBe(
      true,
    );
  });

  it("tidak salah mengenali galat lain", () => {
    expect(isStaleDeployError(new Error("Foto tidak valid"))).toBe(false);
    expect(isStaleDeployError(new TypeError("Failed to fetch"))).toBe(false);
    expect(isStaleDeployError(undefined)).toBe(false);
  });

  it("staleDeployNotice null untuk galat biasa", () => {
    expect(staleDeployNotice(new Error("lain"))).toBeNull();
  });
});
