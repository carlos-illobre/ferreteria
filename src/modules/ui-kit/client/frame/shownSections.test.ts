// RF-US-22 RF-US-24: the menu shows only what the person may open, whatever opens it.
import { describe, expect, it } from "vitest";
import { testMenu, testSetup } from "./frameFixtures";
import { shownSections } from "./shownSections";

const shownWith = (...doors: string[]): string[] =>
  shownSections(testMenu, testSetup(new Set(doors)).canOpen).map(({ id, tabs }) =>
    tabs ? `${id}:${tabs.map((tab) => tab.id).join(",")}` : id,
  );

describe("shownSections", () => {
  it("RF-US-22: only the sections that open, and of a section with tabs, the tabs that open", () => {
    expect(shownWith("home", "loans")).toEqual(["home", "shelves:loans"]);
  });

  it("RF-US-22: a section none of whose tabs opens is not there", () => {
    expect(shownWith("help")).toEqual(["help"]);
    expect(shownWith()).toEqual([]);
  });

  it("RF-US-22: a tab with tabs of its own, with the ones that open; none of them, no tab", () => {
    const tabsWith = (...doors: string[]): unknown =>
      shownSections(testMenu, testSetup(new Set(doors)).canOpen)[0]?.tabs?.map(({ id, tabs }) => [
        id,
        tabs?.map((tab) => tab.id),
      ]);
    expect(tabsWith("members", "holidays")).toEqual([
      ["members", undefined],
      ["staff", ["holidays"]],
    ]);
    expect(tabsWith("members")).toEqual([["members", undefined]]);
  });

  it("RF-US-22: one that is not listed yet is not shown, though its screens open", () => {
    const [home, ...others] = testMenu.map((section) => ({ ...section }));
    const sections = shownSections(
      [{ ...home, isUnlisted: true } as (typeof testMenu)[number], ...others],
      () => true,
    );
    expect(sections.map(({ id }) => id)).toEqual(others.map(({ id }) => id));
  });

  it("RF-US-24: with everything open, the same sections, their counts still read on each render", () => {
    const sections = shownSections(testMenu, () => true);
    expect(sections.every((section, index) => section === testMenu[index])).toBe(true);
    expect(sections).toHaveLength(testMenu.length);
  });
});
