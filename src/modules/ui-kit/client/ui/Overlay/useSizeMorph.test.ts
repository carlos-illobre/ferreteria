// An open window whose content grows or shrinks (a field that appears, a step that changes) eases to its new height
// instead of jumping (ADR-0014), once per change, and not with the animations off.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSizeMorph } from "./useSizeMorph";

interface Eased {
  frames: Keyframe[];
  options: KeyframeAnimationOptions;
  end: () => void;
  finished: Promise<void>;
}

const layerOf = (height: number): { offsetHeight: number; eased: Eased[]; animate: unknown } => {
  const layer = {
    offsetHeight: height,
    eased: [] as Eased[],
    animate: (frames: Keyframe[], options: KeyframeAnimationOptions) => {
      let end = (): void => undefined;
      const finished = new Promise<void>((resolve) => (end = resolve));
      layer.eased.push({ frames, options, end, finished });
      return { finished };
    },
  };
  return layer;
};

const observer = { change: (): void => undefined, isOn: false, box: "" };
const motion = { isOff: false };

const open = (layer: unknown): (() => void) => {
  const parent = {} as Element;
  const ref = { current: layer as HTMLElement | null };
  const Layer = (): null => {
    useSizeMorph(ref);
    return null;
  };
  act(() => render(h(Layer, null), parent));
  return () => act(() => render(null, parent));
};

beforeEach(() => {
  motion.isOff = false;
  observer.isOn = false;
  vi.stubGlobal("document", { documentElement: { dataset: {} } });
  vi.stubGlobal("matchMedia", () => ({ matches: motion.isOff }));
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(change: () => void) {
        observer.change = change;
      }
      observe(_el: unknown, options: { box: string }): void {
        observer.isOn = true;
        observer.box = options.box;
      }
      disconnect(): void {
        observer.isOn = false;
      }
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useSizeMorph", () => {
  it("ADR-0014: a taller content eases from the old height to the new one, clipped while it grows", () => {
    const layer = layerOf(300);
    const close = open(layer);
    expect([observer.isOn, observer.box]).toEqual([true, "border-box"]);
    layer.offsetHeight = 420;
    observer.change();
    expect(layer.eased.map(({ frames, options }) => [frames, options])).toEqual([
      [
        [
          { height: "300px", overflow: "clip" },
          { height: "420px", overflow: "clip" },
        ],
        { duration: 280, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
      ],
    ]);
    close();
    expect(observer.isOn).toBe(false);
  });

  it("ADR-0014: while it eases, its own resizing starts nothing; once done, it goes on from where it ended", async () => {
    const layer = layerOf(300);
    const close = open(layer);
    layer.offsetHeight = 420;
    observer.change();
    layer.offsetHeight = 360;
    observer.change();
    expect(layer.eased).toHaveLength(1);
    layer.eased[0]?.end();
    // Awaited after the hook's own reaction to the same promise: it has run.
    await layer.eased[0]?.finished;
    layer.offsetHeight = 200;
    observer.change();
    expect(layer.eased[1]?.frames[0]).toEqual({ height: "360px", overflow: "clip" });
    close();
  });

  it("ADR-0014: the same height, or the animations off, moves nothing", () => {
    const layer = layerOf(300);
    const close = open(layer);
    observer.change();
    motion.isOff = true;
    layer.offsetHeight = 500;
    observer.change();
    expect(layer.eased).toEqual([]);
    close();
  });

  it("ADR-0014: a window not drawn yet watches nothing", () => {
    const close = open(null);
    expect(observer.isOn).toBe(false);
    close();
  });
});
