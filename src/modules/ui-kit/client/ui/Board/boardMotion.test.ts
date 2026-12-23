// The board's small effects (CU-03, CU-17: a card that moves, appears or lands is seen doing it); none when the
// animations are off (ADR-0014). Vitest runs in Node: the page is made up (boardPageFixtures).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BOARD_EASE, bump, glow, park, pop, shift } from "./boardMotion";
import { boxed, el, fakePage, motionOff, rect, type Page } from "./boardPageFixtures";

let page: Page;
beforeEach(() => (page = fakePage()));
afterEach(() => vi.unstubAllGlobals());

describe("boardMotion", () => {
  it("CU-03: a count that changed jumps in the action colour", () => {
    const count = el("b");
    bump(count);
    bump(null);
    const [jump] = count.animations;
    expect(jump?.keyframes[1]).toMatchObject({ transform: "scale(1.4)", background: "--action-color" });
    expect(jump?.keyframes[1]).toMatchObject({ color: "--on-action-color", offset: 0.35 });
    expect(jump?.options.duration).toBe(560);
  });

  it("CU-17: a card added by the screen pops in, and one that landed glows in the brand colour", () => {
    const card = el("article");
    pop(card);
    glow(card);
    const [popIn, shine] = card.animations;
    expect(popIn?.keyframes[0]).toMatchObject({ opacity: 0 });
    expect(popIn?.options).toMatchObject({ duration: 460, fill: "backwards" });
    expect(shine?.keyframes[0]).toEqual({ boxShadow: "0 0 0 0 --brand-color" });
  });

  it("CU-03: a card that stays in its column slides from where it was, unless it did not move", () => {
    const card = boxed(el("article"), [100, 200, 50, 50]);
    shift(card, rect(100.2, 200.2, 50, 50));
    expect(card.animations).toEqual([]);
    shift(card, rect(90, 260, 50, 50));
    expect(card.animations[0]?.keyframes[0]).toEqual({ transform: "translate(-10px, 60px)" });
    expect(card.animations[0]?.options).toEqual({ duration: 340, easing: BOARD_EASE });
  });

  it("CU-17: a floating card stops what it was doing before it flies again", () => {
    const card = el("article");
    pop(card);
    glow(card);
    park(card);
    expect(card.getAnimations()).toEqual([]);
  });

  it("ADR-0014: with the animations off nothing jumps, pops, glows or slides", () => {
    motionOff(page);
    const card = boxed(el("article"), [0, 0, 50, 50]);
    bump(card);
    pop(card);
    glow(card);
    shift(card, rect(90, 90, 50, 50));
    expect(card.animations).toEqual([]);
  });
});
