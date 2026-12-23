// Once a move is answered the board's cards glide to their new place (CU-03, CU-17): the moved card flies, the
// others slide, new ones pop in and deleted ones shrink. Vitest runs in Node: the page is made up (boardPageFixtures).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { animateChanges, land, type PendingMove } from "./boardFlip";
import { snapshot } from "./boardPlaces";
import { board, boxed, el, fakePage, find, type Page, type PageElement } from "./boardPageFixtures";

let page: Page;
beforeEach(() => (page = fakePage()));
afterEach(() => vi.unstubAllGlobals());

const cardOf = (root: PageElement, id: string): PageElement => find(root, `[data-card="${id}"]`);
const listOf = (root: PageElement, col: string): PageElement => find(root, `[data-list="${col}"]`);
const placed = (root: PageElement, id: string, box: [number, number, number, number]): PageElement =>
  boxed(cardOf(root, id), box);
const ref = (move: PendingMove | null): { current: PendingMove | null } => ({ current: move });

describe("land", () => {
  it("CU-03: the lifted copy flies onto the card where the screen put it", () => {
    const root = board({ open: [], done: ["a1"] });
    placed(root, "a1", [300, 10, 200, 80]);
    const ghost = boxed(el("article"), [20, 10, 200, 80]);
    land(root, { id: "a1", ghost, result: true, isRendered: true });
    expect(ghost.animations[0]?.keyframes[0]).toMatchObject({
      left: "20px",
      transform: "scale(1.04) rotate(-2deg)",
    });
    expect(cardOf(root, "a1").style["visibility"]).toBe("hidden");
  });

  it("CU-17: merged into another card it flies into that one; with a new id, onto the new card", () => {
    const root = board({ open: ["a2", "a3"] });
    placed(root, "a2", [0, 0, 200, 80]);
    placed(root, "a3", [0, 100, 200, 80]);
    const into = boxed(el("article"), [300, 0, 200, 80]);
    land(root, { id: "a1", ghost: into, result: { into: "a2" }, isRendered: true });
    expect(into.animations[0]?.keyframes[2]).toMatchObject({ top: "0px", opacity: 0 });
    const as = boxed(el("article"), [300, 0, 200, 80]);
    land(root, { id: "a1", ghost: as, result: { as: "a3" }, isRendered: true });
    expect(as.animations[0]?.keyframes[2]).toMatchObject({ top: "100px", opacity: 1 });
  });

  it("CU-03: moved by a button, the card flies from where it was; with nothing to fly, the copy just goes", () => {
    const root = board({ open: ["a1"], done: [] });
    const from = snapshot(root).get("a1");
    const old = cardOf(root, "a1");
    placed(root, "a1", [0, 0, 200, 80]);
    land(root, { id: "a1", ghost: null, from, result: true, isRendered: true });
    expect(old.animations).toHaveLength(1);
    const ghost = el("article");
    page.body.append(ghost);
    land(root, { id: "gone", ghost, result: true, isRendered: true });
    land(root, { id: "a1", ghost: null, result: true, isRendered: true });
    expect(ghost.parentElement).toBeNull();
  });
});

describe("animateChanges", () => {
  it("CU-03: after new items a new card pops in, a moved one flies, the others slide, a deleted one shrinks", () => {
    const root = board({ open: ["a1", "a2", "a3"], done: [] });
    placed(root, "a2", [0, 100, 200, 80]);
    placed(root, "a3", [0, 200, 200, 80]);
    const before = snapshot(root);
    const [a1, a2, a3] = [cardOf(root, "a1"), cardOf(root, "a2"), cardOf(root, "a3")];
    a1.remove();
    placed(root, "a2", [0, 0, 200, 80]);
    placed(root, "a3", [300, 0, 200, 80]);
    listOf(root, "done").append(a3);
    listOf(root, "open").append(el("article", { "data-card": "a4" }));
    animateChanges(root, before, ref(null));
    expect(a1.animations[0]?.keyframes[1]).toEqual({ opacity: 0, transform: "scale(0.85)" });
    expect(a2.animations[0]?.keyframes[0]).toEqual({ transform: "translate(0px, 100px)" });
    expect(a3.animations[0]?.keyframes[2]).toMatchObject({ left: "300px" });
    expect(cardOf(root, "a4").animations[0]?.options.fill).toBe("backwards");
  });

  it("CU-17: on the phone, cards that stay, move or go in columns off screen do not move at all", () => {
    const root = board({ open: [], doing: ["a1", "a2"], done: [] }, ["open"]);
    const before = snapshot(root);
    const [a1, a2] = [cardOf(root, "a1"), cardOf(root, "a2")];
    listOf(root, "done").append(a1);
    a2.remove();
    animateChanges(root, before, ref(null));
    expect([a1.animations, a2.animations]).toEqual([[], []]);
    animateChanges(root, snapshot(root), ref(null));
    listOf(root, "open").append(a1);
    animateChanges(root, snapshot(board({ doing: ["a1"] }, [])), ref(null));
    expect(a1.animations).toEqual([]);
  });

  it("CU-03: a card from a column with nothing on screen to come from (no pill, no count) is just there", () => {
    const card = boxed(el("article", { "data-card": "a1" }), [0, 0, 200, 80]);
    const root = el("div", {}, el("section", { "data-col": "open", "data-shown": "" }, card));
    animateChanges(
      root,
      snapshot(el("div", {}, el("section", { "data-col": "gone" }, el("article", { "data-card": "a1" })))),
      ref(null),
    );
    expect(card.animations).toEqual([]);
  });

  it("CU-03: the moved card waits hidden until the screen answers, and lands once it does", () => {
    const root = board({ open: ["a1"], done: [] });
    const before = snapshot(root);
    const card = cardOf(root, "a1");
    listOf(root, "done").append(card);
    const move: PendingMove = { id: "a1", ghost: null, isRendered: false };
    const pending = ref(move);
    animateChanges(root, before, pending);
    expect([card.style["visibility"], move.isRendered, move.from?.col]).toEqual(["hidden", true, "open"]);
    expect(pending.current).toBe(move);
    const again = snapshot(root);
    listOf(root, "open").append(card);
    animateChanges(root, again, ref({ id: "a1", ghost: null, isRendered: false, result: { into: "a9" } }));
    expect(card.animations).toEqual([]);
  });

  it("CU-17: answered before the render, the card lands on it; one that stayed in its column waits", () => {
    const root = board({ open: ["a1", "a2"], done: [] });
    placed(root, "a2", [0, 100, 200, 80]);
    const before = snapshot(root);
    const old = cardOf(root, "a1");
    listOf(root, "open").append(el("article", { "data-card": "a3" }));
    old.remove();
    listOf(root, "done").append(boxed(el("article", { "data-card": "a3" }), [300, 0, 200, 80]));
    const pending = ref({ id: "a1", ghost: null, isRendered: false, result: { as: "a3" } });
    animateChanges(root, before, pending);
    expect(pending.current).toBeNull();
    const stays = ref({ id: "a2", ghost: null, isRendered: false });
    animateChanges(root, snapshot(root), stays);
    expect(stays.current?.isRendered).toBe(false);
  });
});
