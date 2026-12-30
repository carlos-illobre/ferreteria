// docs/ux/lineamientos.md «Scroll»: the hint of «more below» never makes anything worse to see or to press.
import { describe, expect, it } from "vitest";
import { type HintBox, hintFor, type HintSight } from "./hintFor";

const at = (...[left, right, top, bottom]: [number, number, number, number]): HintBox => ({
  left,
  right,
  top,
  bottom,
});
const look = (sight: Partial<HintSight>) =>
  hintFor({ width: 400, height: 600, below: 300, controls: [], ...sight });

describe("plenty left", () => {
  it("the whole fade, and the arrow in the middle", () => expect(look({})).toEqual({ fade: 48, arrow: 200 }));

  it("what is above the hint changes nothing", () =>
    expect(look({ controls: [at(0, 400, 400, 552)] })).toEqual({ fade: 48, arrow: 200 }));

  it("a button cut in the middle: the arrow, beside it, on the nearest side", () => {
    expect(look({ controls: [at(150, 230, 580, 620)] })).toEqual({ fade: 48, arrow: 248 });
    expect(look({ controls: [at(170, 260, 580, 620)] })).toEqual({ fade: 48, arrow: 152 });
  });

  it("two buttons with no room between them: past one of them; with room, between", () => {
    const pair = (gap: number): HintBox[] => [
      at(100, 200 - gap / 2, 580, 620),
      at(200 + gap / 2, 320, 580, 620),
    ];
    expect(look({ controls: pair(8) })?.arrow).toBe(82);
    expect(look({ controls: pair(36) })?.arrow).toBe(200);
  });

  it("one as wide as the box, or with too little beside it: no arrow, the fade alone", () => {
    expect(look({ controls: [at(0, 400, 580, 620)] })).toEqual({ fade: 48, arrow: null });
    expect(look({ controls: [at(30, 370, 580, 620)] })).toEqual({ fade: 48, arrow: null });
  });

  it("a button seen whole stays clear: the fade starts under it; without an arrow, a thin one at least", () => {
    expect(look({ controls: [at(20, 120, 540, 580)] })).toEqual({ fade: 20, arrow: 200 });
    expect(look({ controls: [at(0, 400, 556, 598)] })).toEqual({ fade: 12, arrow: null });
  });
});

describe("a low box", () => {
  it("less fade and no arrow", () =>
    expect(look({ height: 100, below: 90 })).toEqual({ fade: 20, arrow: null }));

  it("the arrow from three times the hint", () => {
    expect(look({ height: 143 })?.arrow).toBeNull();
    expect(look({ height: 144 })?.arrow).toBe(200);
  });

  it("without a size of its own it scrolls nothing", () => expect(look({ height: 0 })).toBeNull());
});

describe("less left than the hint itself", () => {
  it("only a fade as tall as what is left", () => {
    expect(look({ below: 47 })).toEqual({ fade: 47, arrow: null });
    expect(look({ below: 10 })).toEqual({ fade: 10, arrow: null });
  });

  it("at the end, nothing", () => {
    expect(look({ below: 0 })).toBeNull();
    expect(look({ below: 3 })).toBeNull();
    expect(look({ below: -200 })).toBeNull();
  });

  it("nothing over a last button already seen whole", () =>
    expect(look({ below: 20, controls: [at(0, 400, 556, 598)] })).toBeNull());

  it("a button cut or out of sight is told", () => {
    expect(look({ below: 20, controls: [at(0, 400, 576, 620)] })).toEqual({ fade: 20, arrow: null });
    expect(look({ below: 44, controls: [at(0, 400, 602, 644)] })).toEqual({ fade: 44, arrow: 200 });
  });
});
