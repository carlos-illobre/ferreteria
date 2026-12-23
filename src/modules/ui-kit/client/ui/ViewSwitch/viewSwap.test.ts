// «Lista | Tablero» (CU-03 anomalies, CU-17 suggestions): when the view changes, each item seen in both views goes
// from where it was to where it is, and what comes in fades up (ADR-0014: Web Animations, no View Transitions).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  fakeElement,
  fakeViewPage,
  rectOf,
  type Box,
  type FakeAnimation,
  type FakeElement,
} from "./fakeViewPage";
import { captureViewItems, playViewSwap } from "./viewSwap";

let page = fakeViewPage();
const row = (id: string, box: Box, parent: FakeElement = page.body): FakeElement =>
  fakeElement(box, { viewItem: id }, parent);

beforeEach(() => {
  page = fakeViewPage();
  Object.entries(page.globals).forEach(([name, value]) => vi.stubGlobal(name, value));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("captureViewItems", () => {
  it("CU-03: what each item looked like, by its id, only when it can be seen", () => {
    const top = page.body;
    page.items = [
      row("a", { left: 10, top: 10, width: 300, height: 60 }, top),
      // Hidden: no width.
      row("b", { left: 10, top: 80, width: 0, height: 60 }, top),
      // Below the window.
      row("c", { left: 10, top: 900, width: 300, height: 60 }, top),
      // Past the right edge but for its last 2 px: not seen.
      row("d", { left: 1364, top: 10, width: 300, height: 60 }, top),
    ];
    expect([...captureViewItems().keys()]).toEqual(["a"]);
    expect(captureViewItems().get("a")).toMatchObject({ left: 10, top: 10, width: 300, height: 60 });
  });

  it("CU-17: an item scrolled out of the column that holds it is not seen", () => {
    const top = page.body;
    const column = fakeElement({ left: 0, top: 0, width: 320, height: 400 }, {}, top);
    column.overflow = "auto";
    const card = fakeElement({ left: 0, top: 0, width: 320, height: 2000 }, {}, column);
    page.items = [
      row("seen", { left: 10, top: 300, width: 300, height: 60 }, card),
      row("scrolled", { left: 10, top: 500, width: 300, height: 60 }, card),
    ];
    expect([...captureViewItems().keys()]).toEqual(["seen"]);
  });

  it("CU-17: an item outside the page's body (just drawn) is seen by the window alone", () => {
    page.items = [row("loose", { left: 10, top: 10, width: 300, height: 60 }, fakeElement(page.body.box))];
    expect([...captureViewItems().keys()]).toEqual(["loose"]);
  });
});

describe("playViewSwap", () => {
  const from = rectOf({ left: 10, top: 10, width: 600, height: 50 });

  it("ADR-0014: with the animations off, nothing moves", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const pane = fakeElement(page.body.box);
    page.panes = [pane];
    page.items = [row("a", { left: 400, top: 100, width: 280, height: 120 })];
    playViewSwap(new Map([["a", from]]), true);
    expect(pane.animations).toEqual([]);
    expect(page.items[0]?.animations).toEqual([]);
  });

  it("ADR-0014: what comes in fades up from 6 px below", () => {
    const pane = fakeElement(page.body.box);
    page.panes = [pane];
    playViewSwap(new Map(), true);
    expect(pane.animations.map(({ frames, options }) => [frames, options.duration])).toEqual([
      [
        [
          { opacity: 0, transform: "translateY(6px)" },
          { opacity: 1, transform: "none" },
        ],
        260,
      ],
    ]);
  });

  it("CU-03: to the board, a copy of each card flies from its row to its place, one after the other", () => {
    const cards = Array.from({ length: 10 }, (_, index) =>
      row(`c${index}`, { left: 400, top: 100 + index, width: 280, height: 120 }),
    );
    page.items = [row("new", { left: 400, top: 50, width: 280, height: 120 }), ...cards];
    playViewSwap(new Map(cards.map(({ dataset }) => [dataset["viewItem"] ?? "", from])), true);
    const [first] = cards as [FakeElement];
    const [copy, cancelled] = page.appended as [FakeElement, FakeElement];
    const [flight] = copy.animations as [FakeAnimation];
    expect(page.appended).toHaveLength(10);
    expect(copy.removed).toEqual(["data-view-item", "data-card"]);
    expect(copy.style).toMatchObject({ position: "fixed", left: "10px", top: "10px", width: "600px" });
    expect(first.style).toEqual({ visibility: "hidden", animation: "none" });
    expect(flight.frames).toEqual([
      { left: "10px", top: "10px", width: "600px", height: "50px", opacity: 0.4, borderRadius: "6px" },
      { left: "400px", top: "100px", width: "280px", height: "120px", opacity: 1, borderRadius: "16px" },
    ]);
    expect(page.appended.map(({ animations }) => animations[0]?.options.delay)).toEqual([
      0, 30, 60, 90, 120, 150, 180, 210, 240, 240,
    ]);
    flight.onfinish?.();
    expect(copy.isRemoved).toBe(true);
    expect(first.style).toEqual({ visibility: "", animation: "" });
    cancelled.animations[0]?.oncancel?.();
    expect(cancelled.isRemoved).toBe(true);
  });

  it("CU-17: back to the list, each row grows from the card it was", () => {
    const card = rectOf({ left: 400, top: 100, width: 300, height: 100 });
    const listRow = row("a", { left: 100, top: 50, width: 600, height: 50 });
    page.items = [listRow, row("gone", { left: 100, top: 900, width: 600, height: 50 })];
    playViewSwap(
      new Map([
        ["a", card],
        ["gone", card],
      ]),
      false,
    );
    expect(listRow.animations.map(({ frames, options }) => [frames, options.duration])).toEqual([
      [
        [
          { transform: "translate(300px, 50px) scale(0.5, 2)", transformOrigin: "0 0", opacity: 0.5 },
          { transform: "none", transformOrigin: "0 0", opacity: 1 },
        ],
        460,
      ],
    ]);
    expect(page.items[1]?.animations).toEqual([]);
  });
});
