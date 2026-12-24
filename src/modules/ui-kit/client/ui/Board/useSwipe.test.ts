// The phone's board (CU-03, CU-17 on the phone, ADR-0009): a sideways swipe changes the column, a scroll down does
// not, and the tap that ends a swipe does not open a card. Vitest runs in Node: the page is made up (boardPageFixtures).
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { el, fakePage, fire, mountHook, type PageElement } from "./boardPageFixtures";
import { useSwipe } from "./useSwipe";

let view: PageElement;
let track: PageElement;
const onGo = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  fakePage();
  track = el("div", {}, el("section"), el("section"), el("section"));
  view = Object.assign(el("div", {}, track), { clientWidth: 300 });
  onGo.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// The board showing column `active` of three.
const mounted = (active: number): ReturnType<typeof mountHook<object, void>> =>
  mountHook(
    () =>
      useSwipe(
        { current: view },
        { parts: () => ({ view, track, strip: null }), active: { current: active }, count: 3, onGo },
      ),
    {},
  );
const on = (type: string, props: object = {}): { defaultPrevented: boolean } => fire(view, type, props);
// A finger from (150, 100), moved by each step, then lifted after `ms`.
const swipe = (steps: [number, number][], ms = 300, end = "pointerup"): void => {
  on("pointerdown", { clientX: 150, clientY: 100 });
  steps.forEach(([dx, dy]) => on("pointermove", { clientX: 150 + dx, clientY: 100 + dy }));
  vi.advanceTimersByTime(ms);
  on(end);
};

describe("useSwipe", () => {
  it("CU-03: past a fifth of the width the track follows the finger and goes to the next column", () => {
    mounted(0);
    swipe([
      [-30, 2],
      [-80, 4],
    ]);
    expect(view.setPointerCapture).toHaveBeenCalledOnce();
    expect(onGo).toHaveBeenCalledWith(1);
    expect(track.style["transform"]).toBe("translateX(-100%)");
  });

  it("CU-17: to the right it goes to the previous column; a quick flick is enough; past the ends it stays", () => {
    const second = mounted(1);
    swipe([[80, 0]]);
    swipe([[-15, 0]], 0);
    swipe([[12, 0]], 300, "pointercancel");
    expect(onGo.mock.calls).toEqual([[0], [2], [1]]);
    second.unmount();
    mounted(2);
    swipe([[-200, 0]]);
    expect(onGo).toHaveBeenLastCalledWith(2);
  });

  it("CU-03: a scroll down, or a touch that does not move, does not change the column", () => {
    mounted(1);
    swipe([
      [4, 30],
      [-120, 30],
    ]);
    swipe([[5, 5]]);
    on("pointermove", { clientX: 10, clientY: 100 });
    on("pointerup");
    expect(onGo).not.toHaveBeenCalled();
    expect(track.style).toEqual({});
  });

  it("CU-17: the tap that ends a swipe does not open the card; the next one does", () => {
    mounted(0);
    const card = el("article");
    track.children[0]?.append(card);
    const opened = vi.fn();
    view.addEventListener("click", opened, false);
    swipe([[-100, 0]]);
    act(() => void fire(card, "click"));
    expect(opened).not.toHaveBeenCalled();
    vi.runAllTimers();
    fire(card, "click");
    expect(opened).toHaveBeenCalledOnce();
  });

  it("ADR-0009: a board that left the screen, or is not drawn yet, does not listen", () => {
    mounted(0).unmount();
    expect(view.listeners).toEqual([]);
    mountHook(
      () =>
        useSwipe(
          { current: null },
          { parts: () => ({ view, track, strip: null }), active: { current: 0 }, count: 3, onGo },
        ),
      {},
    );
    expect(view.listeners).toEqual([]);
  });
});
