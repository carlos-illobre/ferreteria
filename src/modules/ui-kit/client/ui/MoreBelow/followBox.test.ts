// @vitest-environment happy-dom
// docs/ux/lineamientos.md «Scroll»: the hint of «more below» drawn on its box, and a tap on its arrow.
import { afterEach, expect, it, vi } from "vitest";
import { followBox } from "./followBox";
import type { HintLook } from "./hintFor";

const now = vi.hoisted(() => ({ look: null as HintLook | null, rest: (): void => undefined, stop: vi.fn() }));
vi.mock("./hintFor", () => ({ hintFor: () => now.look }));
vi.mock("./sightOf", () => ({ sightOf: () => ({}) }));
vi.mock("./stepFor", () => ({ stepFor: () => 300 }));
vi.mock("./watchRest", () => ({
  watchRest: (_box: HTMLElement, onRest: () => void) => {
    now.rest = onRest;
    return now.stop;
  },
}));

const setUp = (position = "static") => {
  document.body.innerHTML = `<div style="position: ${position}"></div><div></div>`;
  const [box, hint] = [...document.body.children] as [HTMLElement, HTMLElement];
  const scrollBy = vi.fn();
  box.scrollBy = scrollBy;
  return { box, hint, scrollBy, stop: followBox(hint, box, "--more-1") };
};
afterEach(() => {
  delete document.documentElement.dataset["motion"];
});

it("on the edge of its box, which keeps what gets the cursor above the hint", () => {
  const { box, hint } = setUp();
  expect(hint.style.getPropertyValue("position-anchor")).toBe("--more-1");
  expect(box.style.getPropertyValue("anchor-name")).toBe("--more-1");
  expect([box.style.position, box.style.scrollPaddingBottom]).toEqual(["relative", "min(56px, 20%)"]);
  expect(setUp("sticky").box.style.position).toBe("sticky");
});

it("with its arrow, without it, and gone", () => {
  const { hint } = setUp();
  const drawn = (look: HintLook | null): unknown[] => {
    now.look = look;
    now.rest();
    return ["data-shown", "data-plain"].map((one) => hint.hasAttribute(one));
  };
  expect(drawn({ fade: 48, arrow: 200 })).toEqual([true, false]);
  expect(["--fade", "--arrow"].map((one) => hint.style.getPropertyValue(one))).toEqual(["48px", "200px"]);
  expect(drawn({ fade: 12, arrow: null })).toEqual([true, true]);
  expect(drawn(null)).toEqual([false, true]);
});

it("a tap goes down, at once without motion; stopped, nothing", () => {
  const { hint, scrollBy, stop } = setUp();
  hint.click();
  document.documentElement.dataset["motion"] = "off";
  hint.click();
  expect(scrollBy.mock.calls).toEqual([[{ top: 300, behavior: "smooth" }], [{ top: 300, behavior: "auto" }]]);
  stop();
  hint.click();
  expect(scrollBy).toHaveBeenCalledTimes(2);
  expect(now.stop).toHaveBeenCalled();
});
