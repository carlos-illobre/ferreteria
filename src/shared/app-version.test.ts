// RF-GE-12: the version a page shows, «v0.<merges to main>», and «dev» for a build without its number.
import { describe, expect, it } from "vitest";
import { majorVersion, versionLabel } from "./app-version";

describe("versionLabel", () => {
  it("RF-GE-12: the major 0, before production, and the build's number", () => {
    expect(majorVersion).toBe(0);
    expect(versionLabel("512")).toBe("v0.512");
  });

  it("RF-GE-12: a build without a number, or with anything else, says «dev»", () => {
    expect([undefined, "", "0", "07", "12a", " 12"].map(versionLabel)).toEqual(Array(6).fill("v0.dev"));
  });
});
