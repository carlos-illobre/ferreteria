// docs/ux/lineamientos.md «Scroll»: when the hint of «more below» looks again at its box.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { watchRest } from "./watchRest";

const onRest = vi.fn();
let watched: unknown[];
let change: () => void;
let stopped: number;

beforeEach(() => {
  [watched, stopped] = [[], 0];
  onRest.mockClear();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = (one: unknown): void => void watched.push(one);
      disconnect = (): void => void ([watched, stopped] = [[], stopped + 1]);
    },
  );
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(tell: () => void) {
        change = tell;
      }
      observe = (): void => undefined;
      disconnect = (): void => void (stopped += 1);
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

const boxOf = (children: string[]) =>
  Object.assign(new EventTarget(), { children, scrollTop: 0, clientHeight: 100, scrollHeight: 300 });

it("follows the size of the box and of each thing in it, also of what comes later", () => {
  const box = boxOf(["first"]);
  watchRest(box as unknown as HTMLElement, onRest);
  expect(watched).toEqual([box, "first"]);
  box.children = ["first", "second"];
  change();
  expect(watched).toEqual([box, "first", "second"]);
});

it("once it stops, and as soon as it gets to its end or leaves it; not on every step", () => {
  const box = boxOf([]);
  const stop = watchRest(box as unknown as HTMLElement, onRest);
  const goTo = (top: number): number => {
    box.scrollTop = top;
    box.dispatchEvent(new Event("scroll"));
    return onRest.mock.calls.length;
  };
  expect([goTo(50), goTo(198), goTo(200), goTo(150)]).toEqual([0, 1, 1, 2]);
  box.dispatchEvent(new Event("scrollend"));
  box.dispatchEvent(new Event("animationend"));
  expect(onRest).toHaveBeenCalledTimes(4);
  stopped = 0;
  stop();
  box.dispatchEvent(new Event("scrollend"));
  expect([goTo(200), stopped]).toEqual([4, 2]);
});
