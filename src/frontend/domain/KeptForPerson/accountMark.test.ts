// RNF-29 (S6 UI-2): two accounts are told apart by a mark of their email, never the email itself.
import { describe, expect, it } from "vitest";
import { accountMark } from "./accountMark";

describe("accountMark", () => {
  it("S6 UI-2: the same email, the same mark; another email, another; no email in it", () => {
    const mark = accountMark("usuario1@ejemplo.com");
    expect(accountMark("usuario1@ejemplo.com")).toBe(mark);
    expect(accountMark("usuario2@ejemplo.com")).not.toBe(mark);
    expect(mark).not.toContain("usuario1");
  });
});
