// docs/ux/lineamientos.md «Movimiento»: a value that changes on screen (CU-07 a price, CU-11 a count) flashes once,
// a bit bigger and in the brand's colour, without replaying the screen's entrances; not on the first paint.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFlash, type FlashOrigin } from "./useFlash";

interface Flashed {
  frames: Keyframe[];
  ms: number;
}

const elementOf = (
  text: string,
): { textContent: string; flashes: Flashed[]; animate: (f: Keyframe[], ms: number) => void } => {
  const el = {
    textContent: text,
    flashes: [] as Flashed[],
    animate: (frames: Keyframe[], ms: number) => el.flashes.push({ frames, ms }),
  };
  return el;
};

const mount = (el: unknown, origin?: FlashOrigin): { show: (value: unknown) => void; leave: () => void } => {
  const parent = {} as Element;
  const Probe = ({ value }: { value: unknown }): null => {
    const ref = useFlash<Element>(value, origin);
    ref.current = el as Element;
    return null;
  };
  return {
    show: (value) => act(() => render(h(Probe, { value }), parent)),
    leave: () => act(() => render(null, parent)),
  };
};

const look = { ease: "cubic-bezier(0.2, 0.8, 0.2, 1)", motion: undefined as string | undefined };

beforeEach(() => {
  look.ease = "cubic-bezier(0.2, 0.8, 0.2, 1)";
  look.motion = undefined;
  vi.stubGlobal("document", {
    get documentElement() {
      return { dataset: { motion: look.motion } };
    },
  });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  vi.stubGlobal("getComputedStyle", () => ({
    getPropertyValue: (name: string) =>
      ({ "--ease": ` ${look.ease} `, "--brand-text": " #6b4fd8 " })[name] ?? "",
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useFlash", () => {
  it("lineamientos «Movimiento»: a changed value flashes once, bigger and in the brand's colour", () => {
    const el = elementOf("");
    const { show, leave } = mount(el);
    show("$ 15.388");
    expect(el.flashes).toEqual([]);
    show("$ 15.388");
    expect(el.flashes).toEqual([]);
    show("$ 16.020");
    expect(el.flashes).toEqual([
      {
        frames: [
          { transform: "none", transformOrigin: "left center", easing: look.ease },
          {
            transform: "scale(1.06)",
            color: "#6b4fd8",
            transformOrigin: "left center",
            easing: look.ease,
            offset: 0.35,
          },
          { transform: "none", transformOrigin: "left center" },
        ],
        ms: 480,
      },
    ]);
    leave();
  });

  it("CU-11: a number shown as markup flashes when its text changes, from where it grows", () => {
    const el = elementOf("12");
    const { show, leave } = mount(el, "center");
    show({ type: "Money" });
    el.textContent = "13";
    show({ type: "Money" });
    expect(el.flashes.map(({ frames }) => frames[0]?.transformOrigin)).toEqual(["center center"]);
    show({ type: "Money" });
    expect(el.flashes).toHaveLength(1);
    leave();
  });

  it("CU-07: markup not drawn yet, and then a value, still flashes only on a change", () => {
    const { show, leave } = mount(null);
    show({ type: "Money" });
    expect(() => show("$ 100")).not.toThrow();
    leave();
  });

  it("lineamientos «Movimiento»: without the theme's ease it uses the browser's", () => {
    look.ease = "";
    const el = elementOf("");
    const { show, leave } = mount(el);
    show(1);
    show(2);
    expect(el.flashes[0]?.frames[0]?.easing).toBe("ease");
    leave();
  });

  it("ADR-0014: with the animations off, the value changes without flashing", () => {
    look.motion = "off";
    const el = elementOf("");
    const { show, leave } = mount(el);
    show(1);
    show(2);
    expect(el.flashes).toEqual([]);
    leave();
  });
});
