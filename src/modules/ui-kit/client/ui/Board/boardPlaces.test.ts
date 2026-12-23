// Where the cards, columns, pills and counts of a mounted board are (CU-03 anomalies, CU-17 suggestions: the
// board's columns). Vitest runs in Node: the page is made up (boardPageFixtures).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cardEl, columnOf, fromRect, isShown, snapshot, targetFor, type CardSpot } from "./boardPlaces";
import { board, boxed, el, fakePage, find } from "./boardPageFixtures";

beforeEach(() => fakePage());
afterEach(() => vi.unstubAllGlobals());

describe("boardPlaces", () => {
  it("CU-03: a card is found by its id and belongs to the column around it", () => {
    const root = board({ open: ["a1"], done: [] });
    const card = cardEl(root, "a1");
    expect(card?.dataset["card"]).toBe("a1");
    expect(columnOf(card as Element)).toBe("open");
    expect(cardEl(root, "a9")).toBeNull();
    expect(columnOf(el("div"))).toBe("");
  });

  it("CU-17: a column is on screen when it says so (all on the desktop, the current one on the phone)", () => {
    const root = board({ open: [], done: [] }, ["done"]);
    expect([isShown(root, "open"), isShown(root, "done"), isShown(root, "gone")]).toEqual([
      false,
      true,
      false,
    ]);
  });

  it("CU-03: the board notes where every card is and in which column", () => {
    const root = board({ open: ["a1"], done: ["a2"] });
    boxed(find(root, '[data-card="a2"]'), [300, 40, 200, 80]);
    const spots = snapshot(root);
    expect([...spots.keys()]).toEqual(["a1", "a2"]);
    expect(spots.get("a2")).toMatchObject({ col: "done", rect: { left: 300, top: 40, width: 200 } });
  });

  it("CU-17: a card in a column off screen comes from its pill on the phone, or from the column's count", () => {
    const root = board({ open: ["a1"], done: ["a2"] }, ["open"]);
    boxed(find(root, '[data-card="a1"]'), [10, 10, 200, 80]);
    boxed(find(find(root, 'section[data-col="done"]'), "[data-count]"), [500, 5, 20, 20]);
    const [a1, a2] = [...snapshot(root).values()] as [CardSpot, CardSpot];
    expect(fromRect(root, a1)).toMatchObject({ left: 10 });
    expect(fromRect(root, a2)).toMatchObject({ left: 500 });
    root.prepend(boxed(el("button", { "data-tab": "done" }), [120, 0, 60, 30]));
    expect(fromRect(root, a2)).toMatchObject({ left: 120 });
    expect(fromRect(el("div"), { ...a2, col: "gone" })).toBeNull();
  });

  it("CU-03: a card lands on its card, or merges into another one that jumps", () => {
    const root = board({ open: ["a1"] });
    const card = boxed(find(root, '[data-card="a1"]'), [10, 20, 200, 80]);
    expect(targetFor(root, card, "land")).toMatchObject({
      mode: "land",
      card,
      bumpEl: null,
      rect: { left: 10 },
    });
    expect(targetFor(root, card, "into")).toMatchObject({ mode: "into", card, bumpEl: card });
  });

  it("CU-17: into a folded or hidden column it shrinks into the count or the pill, which jumps", () => {
    const root = board({ open: ["a1"], done: ["a2"] }, ["open"]);
    const folded = find(root, '[data-card="a1"]');
    const count = boxed(find(root, "[data-count]"), [40, 4, 20, 20]);
    expect(targetFor(root, folded, "land")).toMatchObject({
      mode: "gone",
      rect: { left: 40 },
      bumpEl: count,
    });
    const pill = boxed(el("button", { "data-tab": "done" }), [120, 0, 60, 30]);
    const pillCount = el("b", { "data-count": "" });
    root.prepend(pill.append(pillCount));
    const hidden = find(root, '[data-card="a2"]');
    expect(targetFor(root, hidden, "land")).toMatchObject({
      mode: "gone",
      rect: { left: 120 },
      bumpEl: pillCount,
    });
    const lone = el("article", { "data-card": "x" });
    expect(targetFor(el("div", {}, lone), lone, "into")).toEqual({
      rect: lone.box,
      mode: "gone",
      card: lone,
    });
  });
});
