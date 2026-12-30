// The side menu keeps the section one is in in sight (docs/ux/lineamientos.md «Scroll»).
import { afterEach, expect, it, vi } from "vitest";
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { useCurrentInSight } from "./useCurrentInSight";

let resize: () => void;
const observe = vi.fn();
const disconnect = vi.fn();
vi.stubGlobal(
  "ResizeObserver",
  class {
    constructor(tell: () => void) {
      resize = tell;
    }
    observe = observe;
    disconnect = disconnect;
  },
);
afterEach(() => vi.clearAllMocks());

const mount = (box: unknown): Element => {
  const parent = {} as Element;
  const Probe = (): null => {
    const ref = useCurrentInSight("settings");
    ref.current = box as HTMLDivElement | null;
    return null;
  };
  act(() => render(h(Probe, null), parent));
  return parent;
};

it("each time the menu has another height, the current one comes into sight, if it is there", () => {
  const scrollIntoView = vi.fn();
  let current: unknown = { scrollIntoView };
  const box = { querySelector: () => current };
  const parent = mount(box);
  expect(observe).toHaveBeenCalledWith(box);
  resize();
  expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
  current = null;
  resize();
  expect(scrollIntoView).toHaveBeenCalledTimes(1);
  act(() => render(null, parent));
  expect(disconnect).toHaveBeenCalled();
});

it("nothing drawn, nothing watched", () => {
  mount(null);
  expect(observe).not.toHaveBeenCalled();
});
