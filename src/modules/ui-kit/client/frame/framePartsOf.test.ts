// ADR-0055 §2: the host's setup as the frame uses it.
import type { ComponentType } from "preact";
import { describe, expect, it } from "vitest";
import { testSetup } from "./frameFixtures";
import { framePartsOf } from "./framePartsOf";

const drawnBy = (Piece: ComponentType): unknown => (Piece as () => unknown)();

const tabsOf = (open: Set<string>, screenId: string): string[] =>
  framePartsOf(testSetup(open))
    .openTabs(screenId)
    .map(({ id }) => id);

describe("framePartsOf", () => {
  it("RF-US-24: the menu and the tabs follow what may be opened at each moment", () => {
    const open = new Set(["books"]);
    const parts = framePartsOf(testSetup(open));
    expect(parts.sections().map(({ id }) => id)).toEqual(["shelves"]);
    expect(parts.openTabs("books")).toEqual([]);
    open.add("home").add("loans");
    expect(parts.sections().map(({ id }) => id)).toEqual(["home", "shelves"]);
    expect(parts.openTabs("books").map(({ id }) => id)).toEqual(["books", "loans"]);
  });

  it("RF-US-22: a screen that may not be opened keeps its section, with the tabs that may", () => {
    const open = new Set(["members", "holidays"]);
    expect(framePartsOf(testSetup(open)).sectionOf("shifts")?.name).toBe("Personas");
    expect(tabsOf(open, "shifts")).toEqual(["members", "holidays"]);
  });

  it("RF-US-22: whoever may open only one tab sees no row of them", () => {
    expect(tabsOf(new Set(["holidays"]), "holidays")).toEqual([]);
  });

  it("ADR-0009: a section without tabs, or no section, has none", () => {
    expect([tabsOf(new Set(["home"]), "home"), tabsOf(new Set(["home"]), "no-such-screen")]).toEqual([
      [],
      [],
    ]);
  });

  it("ADR-0055 §2: goes to a screen with the host's router", () => {
    const gone: string[] = [];
    framePartsOf(testSetup(new Set(), gone)).useGo()("help");
    expect(gone).toEqual(["/help"]);
  });

  it("ADR-0055 §2: the host's pieces and its entries of «Más» arrive as given", () => {
    const gone: string[] = [];
    const parts = framePartsOf(testSetup(new Set(), gone));
    expect(drawnBy(parts.Bands)).toBe("a piece of the host's");
    parts.useMoreFoot().forEach(({ onClick }) => onClick());
    expect(gone).toEqual(["closed"]);
  });
});
