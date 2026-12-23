// The phone's board shows one column at a time (CU-03, CU-17 on the phone, ADR-0009): the track slides to it, the
// pill follows, the height fits; dragged sideways, the track follows the finger. Vitest runs in Node.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { el, fakePage, type PageElement } from "./boardPageFixtures";
import { dragTrack, fitHeight, slideTrack, type PhoneParts } from "./slideTrack";

beforeEach(() => fakePage());
afterEach(() => vi.unstubAllGlobals());

// Three columns of 300, 500 and 200 px of height, in a view 300 px wide; a pill of three 100 px tabs.
const phone = (): PhoneParts & { view: PageElement; track: PageElement; ink: PageElement } => {
  const track = el(
    "div",
    {},
    ...[300, 500, 200].map((offsetHeight) => Object.assign(el("section"), { offsetHeight })),
  );
  const view = Object.assign(el("div", {}, track), { clientWidth: 300 });
  const ink = el("span", { "data-ink": "" });
  const tabs = [0, 1, 2].map((i) =>
    Object.assign(el("button", { "data-tab": `c${i}` }), { offsetLeft: i * 100 }),
  );
  tabs.forEach((tab) => (tab.offsetWidth = 100));
  const strip = Object.assign(el("div", {}, ink, ...tabs), { scrollWidth: 300 });
  el("div", {}, strip).clientWidth = 300;
  return { view, track, strip, ink };
};

describe("slideTrack", () => {
  it("CU-03: the track slides to the column, the pill's selection follows and the height fits", () => {
    const parts = phone();
    slideTrack(parts, 1, false);
    expect(parts.track.style).toEqual({
      transition: "transform var(--time-nav) var(--ease)",
      transform: "translateX(-100%)",
    });
    expect(parts.ink.style["transform"]).toBe("translateX(100px)");
    expect(parts.view.style["height"]).toBe("500px");
    slideTrack(parts, 2, true);
    expect(parts.track.style["transition"]).toBe("none");
  });

  it("ADR-0009: before the board is in the page, or past its columns, nothing slides or fits", () => {
    slideTrack({ view: null, track: null, strip: null }, 1, false);
    const parts = phone();
    fitHeight(parts, 7);
    fitHeight({ ...parts, view: null }, 0);
    expect(parts.view.style).toEqual({});
  });

  it("CU-17: dragged sideways the track follows the finger and the selection goes between two tabs", () => {
    const parts = phone();
    dragTrack(parts, { index: 1, count: 3, dx: -150 });
    expect(parts.track.style).toEqual({ transition: "none", transform: "translateX(calc(-100% + -150px))" });
    expect(parts.ink.style["transform"]).toBe("translateX(150px)");
  });

  it("CU-03: past the first and the last column the track resists", () => {
    const parts = phone();
    dragTrack(parts, { index: 0, count: 3, dx: 90 });
    expect(parts.track.style["transform"]).toBe("translateX(calc(0% + 30px))");
    expect(parts.ink.style["transform"]).toBe("translateX(0px)");
    dragTrack(parts, { index: 2, count: 3, dx: -90 });
    expect(parts.track.style["transform"]).toBe("translateX(calc(-200% + -30px))");
    dragTrack(parts, { index: 1, count: 3, dx: 90 });
    expect(parts.track.style["transform"]).toBe("translateX(calc(-100% + 90px))");
    dragTrack({ ...parts, view: null }, { index: 1, count: 3, dx: 10 });
    expect(parts.track.style["transform"]).toBe("translateX(calc(-100% + 90px))");
  });
});
