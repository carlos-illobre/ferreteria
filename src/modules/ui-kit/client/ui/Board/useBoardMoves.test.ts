// Every move of the board goes the same way, from a drop, a «Pasar a» button or the menu (CU-03, CU-17): the screen
// answers (at once or later), the card lands where the screen put it or goes back. The page is made up.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  board,
  boxed,
  el,
  fakePage,
  find,
  mountHook,
  type Page,
  type PageElement,
} from "./boardPageFixtures";
import type { BoardMoveResult } from "./boardTypes";
import { useBoardMoves, type BoardMover, type DragHandOff } from "./useBoardMoves";

let page: Page;
let root: PageElement;
const rootRef: { current: PageElement | null } = { current: null };
beforeEach(() => {
  vi.useFakeTimers();
  page = fakePage();
  root = board({ open: ["a1", "a2"], done: [] });
  boxed(find(root, '[data-card="a1"]'), [10, 10, 200, 80]);
  rootRef.current = root;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

interface Props {
  items: number;
  // What the render that shows the new items changes on the page.
  render?: (() => void) | undefined;
}

const mounted = (onMove: () => BoardMoveResult | Promise<BoardMoveResult>) => {
  const hook = mountHook<Props, BoardMover<string>>(
    (p: Props): BoardMover<string> => {
      const mover = useBoardMoves(rootRef, p.items, onMove);
      p.render?.();
      return mover;
    },
    { items: 1 },
  );
  return { start: hook.value().start, show: (render?: () => void) => hook.update({ items: 2, render }) };
};
// The screen draws a1 again in «done».
const moveA1 = (): void => {
  find(root, '[data-card="a1"]').remove();
  find(root, '[data-list="done"]').append(boxed(el("article", { "data-card": "a1" }), [300, 10, 200, 80]));
};
const handOff = (): DragHandOff & { ghost: PageElement } => {
  const ghost = boxed(el("article"), [320, 40, 200, 80]);
  page.body.append(ghost);
  return { ghost, onSettle: vi.fn(), onRefuse: vi.fn() };
};
const button = el("button");

describe("useBoardMoves", () => {
  it("CU-03: from a button, the screen answers at once and the card flies from its place to the new one", () => {
    const onMove = vi.fn(() => true);
    const board = mounted(onMove);
    const old = find(root, '[data-card="a1"]');
    board.start("a1", "done", button);
    expect(onMove).toHaveBeenCalledWith("a1", "done", button);
    board.show(moveA1);
    expect(old.animations[0]?.keyframes[0]).toMatchObject({ left: "10px", transform: "none" });
    vi.runAllTimers();
    expect(old.animations).toHaveLength(1);
  });

  it("CU-17: answered before the board shows the move, the board glides as usual", () => {
    const board = mounted(() => true);
    const old = find(root, '[data-card="a1"]');
    board.start("a1", "done", button);
    vi.advanceTimersByTime(16);
    board.show(moveA1);
    expect(old.animations[0]?.keyframes[2]).toMatchObject({ left: "300px" });
  });

  it("CU-03: dropped and answered later, the drag clears and the copy flies into the card it merged with", async () => {
    let answer: (result: BoardMoveResult) => void = () => undefined;
    const onMove = vi.fn(() => new Promise<BoardMoveResult>((resolve) => (answer = resolve)));
    const board = mounted(onMove);
    boxed(find(root, '[data-card="a2"]'), [10, 100, 200, 80]);
    const drag = handOff();
    board.start("a1", "done", drag);
    expect(onMove).toHaveBeenCalledWith("a1", "done", drag.ghost);
    board.show(() => find(root, '[data-card="a1"]').remove());
    answer({ into: "a2" });
    await vi.advanceTimersByTimeAsync(0);
    expect([drag.onSettle, drag.onRefuse].map((fn) => vi.mocked(fn).mock.calls.length)).toEqual([1, 0]);
    expect(drag.ghost.animations[0]?.keyframes[2]).toMatchObject({ opacity: 0 });
  });

  it("CU-17: a refused or failed move sends the dropped card back", async () => {
    const refused = handOff();
    mounted(() => false).start("a1", "done", refused);
    expect([refused.onSettle, refused.onRefuse].map((fn) => vi.mocked(fn).mock.calls.length)).toEqual([1, 1]);
    const failed = handOff();
    mounted(() => Promise.reject(new Error("sin conexión"))).start("a1", "done", failed);
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.mocked(failed.onRefuse)).toHaveBeenCalledOnce();
  });

  it("CU-03: dropped and accepted with no new render, the copy lands on the card where it is", () => {
    const drag = handOff();
    mounted(() => true).start("a1", "done", drag);
    expect(drag.ghost.animations).toEqual([]);
    vi.advanceTimersByTime(16);
    expect(drag.ghost.animations[0]?.keyframes[2]).toMatchObject({ left: "10px", opacity: 1 });
  });

  it("CU-17: a newer move wins over the answer of an older one", async () => {
    let answer: (result: BoardMoveResult) => void = () => undefined;
    const late = vi.fn(() => new Promise<BoardMoveResult>((resolve) => (answer = resolve)));
    const board = mounted(() => late());
    const first = handOff();
    board.start("a1", "done", first);
    late.mockImplementation(() => Promise.resolve(true));
    board.start("a2", "done", button);
    answer(true);
    await vi.advanceTimersByTimeAsync(20);
    expect(first.onSettle).not.toHaveBeenCalled();
  });

  it("CU-03: a board that left the screen before the answer animates nothing", () => {
    const board = mounted(() => true);
    const drag = handOff();
    board.start("a1", "done", drag);
    rootRef.current = null;
    board.show(moveA1);
    vi.runAllTimers();
    expect(drag.ghost.animations).toEqual([]);
  });
});
