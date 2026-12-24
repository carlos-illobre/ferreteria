// While a card is dragged on the desktop (CU-03, CU-17): the column under it opens a dashed gap, the dropped card
// settles into it, a refused one goes back; with the animations off, at once (ADR-0014). The page is made up.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { boardClass } from "./boardClass";
import { boxed, el, fakePage, motionOff, type Page } from "./boardPageFixtures";
import { closeGap, dropInto, flyBack, gapIn, openGap } from "./dragGap";

let page: Page;
beforeEach(() => {
  vi.useFakeTimers();
  page = fakePage();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const column = (): ReturnType<typeof el> => el("div", {}, el("article"), el("p", { "data-empty": "" }));

describe("dragGap", () => {
  it("CU-03: the column under the card opens a gap of its height at the top, once", () => {
    const list = column();
    openGap(list, 90);
    openGap(list, 90);
    const gap = gapIn(list);
    expect(list.children[0]).toBe(gap);
    expect(list.querySelectorAll(`.${boardClass("gap")}`)).toHaveLength(1);
    expect(gap?.style.height).toBe("90px");
    expect([gap?.classList.contains(boardClass("isOpen")), gap?.getAttribute("aria-hidden")]).toEqual([
      true,
      "true",
    ]);
    expect(list.querySelector("[data-empty]")?.hasAttribute("hidden")).toBe(true);
    expect(list.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
  });

  it("CU-17: the gap closes when the card leaves, and the empty column's text comes back", () => {
    const list = column();
    openGap(list, 90);
    closeGap(list);
    expect(list.querySelector("[data-empty]")?.hasAttribute("hidden")).toBe(false);
    expect(gapIn(list)?.style.height).toBe("0px");
    vi.advanceTimersByTime(260);
    expect(gapIn(list)).toBeNull();
    closeGap(list);
    closeGap(null);
    expect(gapIn(undefined)).toBeNull();
  });

  it("ADR-0014: with the animations off the gap does not scroll smoothly and goes at once", () => {
    motionOff(page);
    const list = column();
    openGap(list, 90);
    expect(list.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "auto" });
    closeGap(list);
    expect(gapIn(list)).toBeNull();
  });

  it("CU-03: a refused card goes back to its place, which waits hidden", () => {
    const card = boxed(el("article"), [10, 20, 200, 80]);
    const ghost = boxed(el("article"), [300, 50, 210, 84]);
    page.body.append(ghost);
    ghost.classList.add(boardClass("isLifted"));
    flyBack(ghost, card);
    const [back] = ghost.animations;
    expect(card.style["visibility"]).toBe("hidden");
    expect(ghost.classList.contains(boardClass("isLifted"))).toBe(false);
    expect(ghost.style).toMatchObject({ left: "300px", top: "50px", width: "200px", height: "80px" });
    expect(back?.keyframes[1]).toEqual({ translate: "-290px -30px" });
    back?.finish();
    expect([ghost.parentElement, card.style["visibility"]]).toEqual([null, ""]);
  });

  it("CU-17: with its place gone, or the animations off, the lifted copy just goes", () => {
    const ghost = el("article");
    page.body.append(ghost);
    flyBack(ghost, null);
    expect(ghost.parentElement).toBeNull();
    motionOff(page);
    page.body.append(ghost);
    flyBack(ghost, el("article"));
    expect([ghost.parentElement, ghost.animations.length]).toEqual([null, 0]);
  });

  it("CU-03: the dropped card settles into the gap before the screen is asked", () => {
    const gap = boxed(el("div"), [400, 100, 200, 0]);
    const ghost = boxed(el("article"), [380, 150, 200, 80]);
    ghost.style["translate"] = "30px 40px";
    const then = vi.fn();
    dropInto(ghost, gap, then);
    const [settle] = ghost.animations;
    expect(settle?.keyframes).toEqual([{ translate: "30px 40px" }, { translate: "50px -10px" }]);
    expect(then).not.toHaveBeenCalled();
    settle?.finish();
    expect(then).toHaveBeenCalledOnce();
    const still = boxed(el("article"), [400, 120, 200, 80]);
    dropInto(still, gap, then);
    expect(still.animations[0]?.keyframes).toEqual([{ translate: "0px 0px" }, { translate: "0px -20px" }]);
  });

  it("CU-17: with no gap, or the animations off, the screen is asked at once", () => {
    const then = vi.fn();
    dropInto(el("article"), null, then);
    motionOff(page);
    dropInto(el("article"), el("div"), then);
    expect(then).toHaveBeenCalledTimes(2);
  });
});
