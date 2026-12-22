// CU-20 ADR-0047 §3: «Copias de seguridad» goes in the column of who may sign in (features/admin AdminDesktop), so
// whoever manages the copies also gets that list: backups.manage is exclusive, and an exclusive permission brings it.
import { describe, expect, it } from "vitest";
import { adminParts } from "./adminParts";

describe("adminParts", () => {
  it("CU-20: managing the copies also sends the list of who may sign in, and opens the screen", () => {
    expect(adminParts.users).toContain("backups.manage");
    expect(adminParts.any).toContain("backups.manage");
  });
});
