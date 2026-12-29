// CU-06: the section that is active in the menu while a screen is open.
import { describe, expect, it } from "vitest";
import { testMenu, testScreens } from "./frameFixtures";
import { sectionOf } from "./sectionOf";

const idFor = (screenId: string): string | undefined =>
  sectionOf({ menu: testMenu, screens: testScreens }, screenId)?.id;

describe("sectionOf", () => {
  it("ADR-0009: a section without tabs is its own screen; a tab belongs to the section that has it", () => {
    expect(idFor("home")).toBe("home");
    expect(idFor("loans")).toBe("shelves");
    expect([idFor("holidays"), idFor("shift")]).toEqual(["people", "people"]);
  });

  it("CU-06: a screen opened from a list belongs to the list's section", () => {
    expect(idFor("book")).toBe("shelves");
  });

  it("ADR-0009: a screen that is not in the menu has no section", () => {
    expect(idFor("no-such-screen")).toBeUndefined();
  });
});
