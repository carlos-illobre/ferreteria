// Drag and drop on the desktop board with the pointer (CU-03, CU-17): past 6 px the card lifts, Esc cancels, and
// the click that ends a drag does not open the card. Vitest runs in Node: the page is made up (boardPageFixtures).
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  board,
  boxed,
  el,
  fakePage,
  find,
  fire,
  mountHook,
  type Page,
  type PageElement,
} from "./boardPageFixtures";
import { useBoardDrag } from "./useBoardDrag";

let page: Page;
let root: PageElement;
const targetsOf = vi.fn(() => ["done"]);
const onDrop = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  page = fakePage();
  root = board({ open: ["a1"], done: [] });
  boxed(find(root, 'section[data-col="open"]'), [0, 0, 280, 500]);
  boxed(find(root, 'section[data-col="done"]'), [300, 0, 280, 500]);
  boxed(find(root, '[data-card="a1"]'), [10, 60, 260, 90]).append(el("button"));
  page.body.append(root);
  onDrop.mockClear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const mounted = (
  isOn = true,
): ReturnType<typeof mountHook<{ isOn: boolean }, ReturnType<typeof useBoardDrag>>> =>
  mountHook(({ isOn }: { isOn: boolean }) => useBoardDrag({ current: root }, isOn, { targetsOf, onDrop }), {
    isOn,
  });
const card = (): PageElement => find(root, '[data-card="a1"]');
const on = (at: PageElement, type: string, props: object = {}): { defaultPrevented: boolean } => {
  let e = { defaultPrevented: false };
  act(() => void (e = fire(at, type, props)));
  return e;
};
const press = (at: PageElement, props: object = {}): void => {
  on(at, "pointerdown", { clientX: 20, clientY: 70, ...props });
};
const moveTo = (clientX: number, clientY: number): void =>
  void on(page.document, "pointermove", { clientX, clientY });

describe("useBoardDrag", () => {
  it("CU-03: past 6 px the card lifts and the board knows where it may go and which column is under it", () => {
    const hook = mounted();
    press(card());
    moveTo(23, 72);
    expect(hook.value()).toBeNull();
    moveTo(320, 100);
    expect(hook.value()).toEqual({ src: "open", targets: ["done"], over: "done" });
  });

  it("CU-17: dropped on a column that takes it the screen decides, and the click that ends the drag is swallowed", () => {
    const hook = mounted();
    press(card());
    moveTo(320, 100);
    on(page.document, "pointerup");
    page.body.children.at(-1)?.animations[0]?.finish();
    expect(onDrop).toHaveBeenCalledWith("a1", "done", expect.anything());
    expect(on(card(), "click").defaultPrevented).toBe(true);
    vi.runAllTimers();
    expect(on(card(), "click").defaultPrevented).toBe(false);
    expect(hook.value()?.over).toBe("done");
  });

  it("CU-03: Esc cancels the drag; other keys do nothing", () => {
    const hook = mounted();
    press(card());
    moveTo(320, 100);
    on(page.document, "keydown", { key: "a" });
    expect(hook.value()).not.toBeNull();
    on(page.document, "keydown", { key: "Escape" });
    expect(hook.value()).toBeNull();
    moveTo(330, 100);
    on(page.document, "pointerup");
    expect(onDrop).not.toHaveBeenCalled();
  });

  it("CU-17: a button of the card, another mouse button or a press outside the cards does not drag", () => {
    const hook = mounted();
    press(find(card(), "button"));
    moveTo(320, 100);
    press(card(), { button: 2 });
    moveTo(320, 100);
    press(root);
    moveTo(320, 100);
    expect(hook.value()).toBeNull();
    expect(on(card(), "click").defaultPrevented).toBe(false);
  });

  it("CU-03: a board that does not drag, or that left the screen, does not listen", () => {
    const off = mounted(false);
    press(card());
    moveTo(320, 100);
    expect(off.value()).toBeNull();
    const hook = mounted();
    hook.unmount();
    expect([root.listeners, page.document.listeners]).toEqual([[], []]);
    mountHook(() => useBoardDrag({ current: null }, true, { targetsOf, onDrop }), {});
    expect(root.listeners).toEqual([]);
  });
});
