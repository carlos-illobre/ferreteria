// docs/ux/lineamientos.md «Scroll»: it is seen whether a box has more below, without listening to its scrolling.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { watchEnd } from "./watchEnd";

const box = { children: [] as unknown[], clientHeight: 100 };
const piece = (offsetHeight = 10, dataset = {}): unknown => ({ offsetHeight, dataset });
let watched: unknown[];
let see: (...ratios: number[]) => void;
let change: () => void;
let stopped: number;
const onChange = vi.fn();
const watch = (): (() => void) => watchEnd(box as unknown as HTMLElement, onChange);

beforeEach(() => {
  [watched, stopped] = [[], 0];
  onChange.mockClear();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(tell: (entries: { intersectionRatio: number }[]) => void) {
        see = (...ratios) => tell(ratios.map((intersectionRatio) => ({ intersectionRatio })));
      }
      observe = (one: unknown): void => void watched.push(one);
      unobserve = (one: unknown): void => void (watched = watched.filter((each) => each !== one));
      disconnect = (): void => void (stopped += 1);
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

it("has more while its last thing is not seen whole, by the last word of the browser", () => {
  const [first, last] = [piece(), piece()];
  box.children = [first, last, piece(0), piece(44, { moreBelow: "" })];
  const stop = watch();
  expect(watched).toEqual([last]);
  see(1, 0.4);
  see(1);
  see();
  expect(onChange.mock.calls).toEqual([[true], [false], [false]]);
  stop();
  expect(stopped).toBe(2);
});

it("a box without a size of its own scrolls nothing", () => {
  [box.children, box.clientHeight] = [[piece()], 0];
  watch();
  see(0.2);
  expect(onChange.mock.calls).toEqual([[false]]);
  box.clientHeight = 100;
});

it("follows the last thing when the list grows, and an empty box has nothing more", () => {
  const [first, last] = [piece(), piece()];
  box.children = [first];
  watch();
  change();
  box.children = [first, last];
  change();
  expect(watched).toEqual([last]);
  box.children = [];
  change();
  expect([watched, onChange.mock.calls]).toEqual([[], [[false]]]);
});
