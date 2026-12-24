// A window that closes leaves at once for the app, while a still copy of it plays the way out where it was, with the
// same scroll, and goes away (ADR-0014); with the animations off it just goes. The copy keeps no id, so a window opened
// again at once is the one its labels point to; a hidden field's copy holds only as many dots as it showed (S3 PAN-4).
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useExit, type Exit } from "./useExit";

interface FakeLayer {
  ids: { id: string | null }[];
  isConnected: boolean;
  scrolls: { scrollTop: number }[];
  classes: Set<string>;
  inert?: boolean;
  attributes: Record<string, string>;
  next: FakeLayer[];
  isRemoved: boolean;
  secrets: { value: string }[];
}

const layerOf = (
  scrolls: number[],
  classes: string[] = ["isIn"],
  secrets: string[] = [],
): FakeLayer & Record<string, unknown> => {
  const layer = {
    // The hidden fields inside it, with what was typed (the browser copies a field's value with it).
    secrets: secrets.map((value) => ({ value })),
    ids: [{ id: "secret-value" as string | null }],
    isConnected: true,
    scrolls: scrolls.map((scrollTop) => ({ scrollTop })),
    classes: new Set(classes),
    attributes: {} as Record<string, string>,
    next: [] as FakeLayer[],
    isRemoved: false,
    // Every element inside it, and those with an id.
    querySelectorAll: (selector: string) => {
      if (selector === "[id]") return layer.ids.map((each) => ({ removeAttribute: () => (each.id = null) }));
      return selector === 'input[type="password"]' ? layer.secrets : layer.scrolls;
    },
    classList: {
      remove: (name: string) => layer.classes.delete(name),
      add: (name: string) => layer.classes.add(name),
    },
    setAttribute: (name: string, value: string) => (layer.attributes[name] = value),
    removeAttribute: (name: string) => (layer.attributes[`-${name}`] = "removed"),
    getBoundingClientRect: () => ({}),
    after: (copy: FakeLayer) => layer.next.push(copy),
    remove: () => (layer.isRemoved = true),
    cloneNode: () =>
      layerOf(
        scrolls.map(() => 0),
        [...layer.classes],
        layer.secrets.map(({ value }) => value),
      ),
  };
  return layer;
};

const motion = { isOff: false };
const copyClasses = (layer: FakeLayer): string[] => [...(layer.next[0]?.classes ?? [])];

const showAndClose = (layer: FakeLayer | null, exit: Exit): void => {
  const parent = {} as Element;
  const ref = { current: layer as HTMLElement | null };
  const Layer = (): null => {
    useExit(ref, exit);
    return null;
  };
  act(() => render(h(Layer, null), parent));
  act(() => render(null, parent));
};

beforeEach(() => {
  motion.isOff = false;
  vi.useFakeTimers();
  vi.stubGlobal("document", { documentElement: { dataset: {} } });
  vi.stubGlobal("matchMedia", () => ({ matches: motion.isOff }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useExit", () => {
  it("ADR-0014: a copy, hidden from the reader, not touchable and without ids, plays the way out and goes away after it", () => {
    const layer = layerOf([0, 120]);
    showAndClose(layer, { isIn: "isIn", isOut: "isOut", ms: 220 });
    const [copy] = layer.next as [FakeLayer];
    expect(copy.inert).toBe(true);
    expect(copy.attributes).toEqual({ "aria-hidden": "true", "-id": "removed" });
    expect([copy.ids, layer.ids]).toEqual([[{ id: null }], [{ id: "secret-value" }]]);
    expect([...copy.classes]).toEqual(["isOut"]);
    expect(copy.scrolls.map(({ scrollTop }) => scrollTop)).toEqual([0, 120]);
    vi.advanceTimersByTime(219);
    expect(copy.isRemoved).toBe(false);
    vi.advanceTimersByTime(1);
    expect(copy.isRemoved).toBe(true);
  });

  it("ADR-0049 §3.1 RF-CF-16 S3 PAN-4: the copy never holds what was typed in a hidden field: the same dots, nothing else", () => {
    const layer = layerOf([], ["isIn"], ["github_pat_inventado1234", ""]);
    showAndClose(layer, { isIn: "isIn", ms: 160 });
    const [copy] = layer.next as [FakeLayer];
    expect(copy.secrets.map(({ value }) => value)).toEqual(["•".repeat(24), ""]);
    expect(layer.secrets[0]?.value).toBe("github_pat_inventado1234");
  });

  it("ADR-0014: when the way out is the way in backwards, the copy only loses the class that holds it", () => {
    const layer = layerOf([], ["isIn", "box"]);
    showAndClose(layer, { isIn: "isIn", ms: 160 });
    expect(copyClasses(layer)).toEqual(["box"]);
  });

  it("ADR-0014: a layer without its classes yet is copied as it is", () => {
    const layer = layerOf([], ["box"]);
    showAndClose(layer, { isIn: undefined, ms: 160 });
    expect(copyClasses(layer)).toEqual(["box"]);
  });

  it("ADR-0014: with the animations off, or a layer already gone or never drawn, nothing plays", () => {
    motion.isOff = true;
    const off = layerOf([]);
    showAndClose(off, { isIn: "isIn", ms: 160 });
    motion.isOff = false;
    const gone = { ...layerOf([]), isConnected: false };
    showAndClose(gone, { isIn: "isIn", ms: 160 });
    showAndClose(null, { isIn: "isIn", ms: 160 });
    expect([off.next, gone.next]).toEqual([[], []]);
  });
});
