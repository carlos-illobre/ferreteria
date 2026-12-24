// S7 UI-2 UI-6 (RF-CF-21): what covers the screen starts under the bands, whatever their height.
import { h, render, type RefObject } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePublishedHeight } from "./usePublishedHeight";

const style = new Map<string, string>();
const watched = { resize: (): void => undefined, elements: [] as unknown[], isOn: false };

class FakeResizeObserver {
  constructor(onResize: () => void) {
    watched.resize = onResize;
  }
  observe(element: unknown): void {
    watched.elements.push(element);
    watched.isOn = true;
  }
  disconnect(): void {
    watched.isOn = false;
  }
}

beforeEach(() => {
  style.clear();
  watched.elements = [];
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  vi.stubGlobal("document", {
    documentElement: {
      style: {
        setProperty: (name: string, value: string) => style.set(name, value),
        removeProperty: (name: string) => style.delete(name),
      },
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

const mount = (bands: RefObject<HTMLDivElement | null>): Element => {
  const parent = {} as Element;
  const Probe = (): null => {
    usePublishedHeight(bands);
    return null;
  };
  act(() => render(h(Probe, null), parent));
  return parent;
};

describe("usePublishedHeight", () => {
  it("S7 UI-2: publishes the height of the bands and follows it; without the frame, none", () => {
    const box = { height: 40 };
    const element = { getBoundingClientRect: () => box } as unknown as HTMLDivElement;
    const parent = mount({ current: element });
    expect(watched.elements).toEqual([element]);
    watched.resize();
    expect(style.get("--frame-bands")).toBe("40px");
    box.height = 0;
    watched.resize();
    expect(style.get("--frame-bands")).toBe("0px");
    act(() => render(null, parent));
    expect([style.has("--frame-bands"), watched.isOn]).toEqual([false, false]);
  });

  it("S7 UI-2: nothing drawn, nothing watched", () => {
    mount({ current: null });
    expect(watched.elements).toEqual([]);
  });
});
