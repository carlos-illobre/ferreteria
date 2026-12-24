// The filled pill under the chosen option (Segmented, the frame's tabs) slides to it (ADR-0014): placed at once the
// first time, then with its transition; in its own row when the phone wraps the options 2 by 2 (ADR-0009).
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSlidingInk } from "./useSlidingInk";

class FakeHTMLElement {
  style: Partial<CSSStyleDeclaration> = {};
  // Where the option is in its box, and its size.
  offsetLeft = 0;
  offsetTop = 0;
  offsetWidth = 0;
  offsetHeight = 0;
  constructor(
    readonly name: string,
    offsets: number[] = [],
  ) {
    // Missing ones are 0: an option not drawn yet.
    const [left, top, width, height] = [...offsets, 0, 0, 0, 0] as [number, number, number, number];
    [this.offsetLeft, this.offsetTop, this.offsetWidth, this.offsetHeight] = [left, top, width, height];
  }
}

interface FakeBox {
  children: unknown[];
  querySelector: (selector: string) => FakeHTMLElement | null;
}

const boxOf = (items: FakeHTMLElement[], ink: FakeHTMLElement | null): FakeBox => ({
  // An <svg> among the children is not an option.
  children: [ink, { tagName: "svg" }, ...items].filter(Boolean),
  querySelector: (selector) =>
    selector === "[data-ink]" ? ink : (items.find(({ name }) => `[name=${name}]` === selector) ?? null),
});

const observers: { place: () => void; isOff: boolean }[] = [];
const resize = (): void => observers.filter(({ isOff }) => !isOff).forEach(({ place }) => place());

const mount = (box: FakeBox | null, key: () => string): { show: () => void; leave: () => void } => {
  const parent = {} as Element;
  const Probe = (): null => {
    useSlidingInk<HTMLElement>(key(), `[name=${key()}]`).box.current = box as unknown as HTMLElement;
    return null;
  };
  return {
    show: () => act(() => render(h(Probe, null), parent)),
    leave: () => act(() => render(null, parent)),
  };
};

beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal("HTMLElement", FakeHTMLElement);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      readonly entry: { place: () => void; isOff: boolean };
      constructor(place: () => void) {
        this.entry = { place, isOff: false };
        observers.push(this.entry);
      }
      observe(): void {}
      disconnect(): void {
        this.entry.isOff = true;
      }
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useSlidingInk", () => {
  it("ADR-0014: under the chosen option at once, then sliding to the next one chosen", () => {
    const ink = new FakeHTMLElement("ink");
    const items = [new FakeHTMLElement("a", [0, 0, 90, 36]), new FakeHTMLElement("b", [90, 0, 120, 36])];
    let chosen = "a";
    const { show, leave } = mount(boxOf(items, ink), () => chosen);
    show();
    expect(ink.style).toEqual({
      transition: "none",
      width: "90px",
      top: "",
      bottom: "",
      height: "",
      transform: "translateX(0px)",
    });
    chosen = "b";
    show();
    expect(ink.style).toMatchObject({ transition: "", width: "120px", transform: "translateX(90px)" });
    leave();
    expect(observers.every(({ isOff }) => isOff)).toBe(true);
  });

  it("ADR-0014: it follows the option's size when it changes (fonts, width)", () => {
    const ink = new FakeHTMLElement("ink");
    const item = new FakeHTMLElement("a", [0, 0, 90, 36]);
    const { show, leave } = mount(boxOf([item], ink), () => "a");
    show();
    item.offsetWidth = 100;
    resize();
    expect(ink.style).toMatchObject({ transition: "", width: "100px" });
    leave();
  });

  it("ADR-0009: on the phone's 2 by 2, only across the chosen option's row", () => {
    const ink = new FakeHTMLElement("ink");
    const items = [
      new FakeHTMLElement("a", [0, 0, 160, 36]),
      new FakeHTMLElement("b", [160, 0, 160, 36]),
      new FakeHTMLElement("c", [0, 40, 160, 36]),
    ];
    const { show, leave } = mount(boxOf(items, ink), () => "c");
    show();
    expect(ink.style).toEqual({
      transition: "none",
      width: "160px",
      top: "0",
      bottom: "auto",
      height: "36px",
      transform: "translate(0px, 40px)",
    });
    leave();
  });

  it("ADR-0014: while the box is not drawn yet, it waits and is placed at once when it shows", () => {
    const ink = new FakeHTMLElement("ink");
    const item = new FakeHTMLElement("a");
    const { show, leave } = mount(boxOf([item], ink), () => "a");
    show();
    expect(ink.style).toEqual({});
    item.offsetWidth = 90;
    resize();
    expect(ink.style).toMatchObject({ transition: "none", width: "90px" });
    leave();
  });

  it("ADR-0014: without its pill, or without a box, nothing moves", () => {
    const item = new FakeHTMLElement("a", [0, 0, 90, 36]);
    const noInk = mount(boxOf([item], null), () => "a");
    noInk.show();
    expect(item.style).toEqual({});
    noInk.leave();
    const noBox = mount(null, () => "a");
    noBox.show();
    expect(observers).toHaveLength(1);
    noBox.leave();
  });
});
