// ADR-0055 §2: the host's setup as the frame uses it.
import type { ComponentType } from "preact";
import { describe, expect, it } from "vitest";
import { testSetup } from "./frameFixtures";
import { framePartsOf } from "./framePartsOf";

const drawnBy = (Piece: ComponentType): unknown => (Piece as () => unknown)();

describe("framePartsOf", () => {
  it("RF-US-24: the menu and the tabs follow what may be opened at each moment", () => {
    const open = new Set(["books"]);
    const parts = framePartsOf(testSetup(open));
    expect(parts.sections().map(({ id }) => id)).toEqual(["shelves"]);
    expect(parts.openTabs("books").map(({ id }) => id)).toEqual(["books"]);
    open.add("home").add("loans");
    expect(parts.sections().map(({ id }) => id)).toEqual(["home", "shelves"]);
    expect(parts.openTabs("books").map(({ id }) => id)).toEqual(["books", "loans"]);
  });

  it("RF-US-22: a screen that may not be opened keeps its section, with the tabs that may", () => {
    const parts = framePartsOf(testSetup(new Set(["loans"])));
    expect(parts.sectionOf("books")?.name).toBe("Estantes");
    expect(parts.openTabs("books").map(({ id }) => id)).toEqual(["loans"]);
  });

  it("ADR-0009: a section without tabs, or no section, has none", () => {
    const parts = framePartsOf(testSetup(new Set(["home"])));
    expect([parts.openTabs("home"), parts.openTabs("no-such-screen")]).toEqual([[], []]);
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
