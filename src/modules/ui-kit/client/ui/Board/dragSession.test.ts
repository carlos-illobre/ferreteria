// A card dragged across the desktop board's columns (CU-03, CU-17): it lifts, follows the pointer, opens a gap in
// the column it may go to, and on the drop the screen decides. Vitest runs in Node: the page is made up.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { boardClass } from "./boardClass";
import { board, boxed, fakePage, find, type Page, type PageElement } from "./boardPageFixtures";
import { cancel, drop, follow, lift, type DragHooks } from "./dragSession";
import { gapIn } from "./dragGap";
import type { DragHandOff } from "./useBoardMoves";

let page: Page;
let root: PageElement;
let hooks: DragHooks;
const onChange = vi.fn<DragHooks["onChange"]>();
const onDrop = vi.fn<DragHooks["onDrop"]>();
beforeEach(() => {
  vi.useFakeTimers();
  page = fakePage();
  // Three columns side by side: «open» (where the card is), «doing» and «done»; «done» does not take it.
  root = board({ open: ["a1"], doing: [], done: [] });
  ["open", "doing", "done"].forEach((col, i) => {
    boxed(find(root, `section[data-col="${col}"]`), [i * 300, 0, 280, 500]);
    find(root, `[data-list="${col}"]`).offsetHeight = 400;
  });
  const card = boxed(find(root, '[data-card="a1"]'), [10, 60, 260, 90]);
  card.offsetHeight = 90;
  page.body.append(root);
  onChange.mockClear();
  onDrop.mockClear();
  hooks = { root, targetsOf: vi.fn(() => ["doing"]), onChange, onDrop };
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const card = (): PageElement => find(root, '[data-card="a1"]');
const at = (clientX: number, clientY: number): PointerEvent => ({ clientX, clientY }) as PointerEvent;
const lifted = (): ReturnType<typeof lift> => lift(hooks, card(), { x: 20, y: 70 });

describe("dragSession", () => {
  it("CU-03: the card lifts: a copy follows the pointer while the card stays as a place holder", () => {
    const live = lifted();
    const ghost = live.ghost as PageElement;
    expect(ghost.parentElement).toBe(page.body);
    expect([ghost.hasAttribute("data-card"), ghost.classList.contains(boardClass("isLifted"))]).toEqual([
      false,
      true,
    ]);
    expect(ghost.style).toMatchObject({ left: "10px", top: "60px", width: "260px", height: "90px" });
    expect(card().classList.contains(boardClass("isSource"))).toBe(true);
    expect(page.body.classList.contains(boardClass("grabbing"))).toBe(true);
    expect(page.removeAllRanges).toHaveBeenCalled();
    expect(hooks.targetsOf).toHaveBeenCalledWith("a1");
    expect(onChange).toHaveBeenLastCalledWith({ src: "open", targets: ["doing"], over: null });
  });

  it("CU-17: over a column that takes it, that column opens a gap; over one that does not, or off the board, nothing", () => {
    const live = lifted();
    follow(hooks, live, at(320, 100));
    expect(live.ghost.style.translate).toBe("300px 30px");
    expect(gapIn(find(root, '[data-list="doing"]'))?.style.height).toBe("90px");
    expect(onChange).toHaveBeenLastCalledWith({ src: "open", targets: ["doing"], over: "doing" });
    follow(hooks, live, at(330, 530));
    expect(onChange).toHaveBeenCalledTimes(2);
    follow(hooks, live, at(320, 600));
    expect(onChange).toHaveBeenLastCalledWith({ src: "open", targets: ["doing"], over: null });
    follow(hooks, live, at(620, 100));
    expect(onChange).toHaveBeenCalledTimes(3);
    vi.runAllTimers();
    expect(gapIn(find(root, '[data-list="doing"]'))).toBeNull();
  });

  it("CU-03: a folded column takes the card without opening a gap", () => {
    find(root, '[data-list="doing"]').offsetHeight = 0;
    const live = lifted();
    follow(hooks, live, at(320, 100));
    expect(gapIn(find(root, '[data-list="doing"]'))).toBeNull();
    expect(live.over).toBe("doing");
  });

  it("CU-17: dropped on a column that takes it, it settles into the gap and then the screen decides", () => {
    const live = lifted();
    follow(hooks, live, at(320, 100));
    drop(hooks, live);
    expect(onDrop).not.toHaveBeenCalled();
    (live.ghost as PageElement).animations[0]?.finish();
    expect(onDrop).toHaveBeenCalledWith("a1", "doing", expect.objectContaining({ ghost: live.ghost }));
    const handOff = onDrop.mock.calls[0]?.[2] as DragHandOff;
    handOff.onSettle();
    expect(card().classList.contains(boardClass("isSource"))).toBe(false);
    expect(page.body.classList.contains(boardClass("grabbing"))).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith(null);
    handOff.onRefuse();
    expect(card().style["visibility"]).toBe("hidden");
  });

  it("CU-03: dropped where it may not go, or cancelled, it goes back to its place", () => {
    const live = lifted();
    follow(hooks, live, at(620, 100));
    drop(hooks, live);
    expect(onDrop).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect((live.ghost as PageElement).animations[0]?.keyframes[1]).toEqual({ translate: "0px 0px" });
    const again = lifted();
    cancel(hooks, again);
    expect(card().classList.contains(boardClass("isSource"))).toBe(false);
  });
});
