// ADR-0009 RF-US-22: what a section of the menu opens.
import { describe, expect, it } from "vitest";
import { firstScreenOf } from "./firstScreenOf";
import { testMenu, testSetup } from "./frameFixtures";
import { shownSections } from "./shownSections";

describe("firstScreenOf", () => {
  it("ADR-0009: a section with tabs opens its first tab; one without, itself", () => {
    expect(testMenu.map(firstScreenOf)).toEqual(["home", "books", "members", "help"]);
  });

  it("RF-US-22: the first tab the person may open", () => {
    expect(shownSections(testMenu, testSetup(new Set(["loans"])).canOpen).map(firstScreenOf)).toEqual([
      "loans",
    ]);
    // Of a tab with tabs of its own, the first of them.
    expect(shownSections(testMenu, testSetup(new Set(["holidays"])).canOpen).map(firstScreenOf)).toEqual([
      "holidays",
    ]);
  });
});
