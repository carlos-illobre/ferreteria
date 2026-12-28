// RNF-30: an account has at most sheetsPerAccount sheets waiting to be read; nobody else waits for that.
import { describe, expect, it } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { sheetOfAccount } from "./sheetOfAccount";

const { sheetsPerAccount } = securityLimits;

describe("sheetOfAccount", () => {
  it("RNF-30: one past the limit is asked to wait, until one of its own ends; another account is not", async () => {
    const ends: (() => void)[] = [];
    const wait = (userId: string): Promise<string> =>
      sheetOfAccount(userId, () => new Promise((resolve) => ends.push(() => resolve("leída"))));
    const mine = Array.from({ length: sheetsPerAccount }, () => wait("usuario1"));
    await expect(wait("usuario1")).rejects.toMatchObject({ status: 429, code: "too_many_sheets" });
    const theirs = wait("usuario2");
    ends[0]?.();
    await expect(mine[0]).resolves.toBe("leída");
    const next = wait("usuario1");
    ends.forEach((end) => end());
    await expect(Promise.all([...mine, theirs, next])).resolves.toHaveLength(sheetsPerAccount + 2);
  });

  it("RNF-30: one that fails leaves its place", async () => {
    const fail = (): Promise<string> =>
      sheetOfAccount("usuario3", () => Promise.reject(new Error("ilegible")));
    for (let turn = 0; turn <= sheetsPerAccount; turn += 1) await expect(fail()).rejects.toThrow("ilegible");
  });
});
