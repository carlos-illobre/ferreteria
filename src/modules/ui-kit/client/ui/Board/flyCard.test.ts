// A card that changes column flies to where it lands; one deleted by the screen shrinks where it was (CU-03,
// CU-17); with the animations off they just appear (ADR-0014). Vitest runs in Node: the page is made up.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { boardClass } from "./boardClass";
import type { FakeAnimation } from "./boardBoxFixtures";
import { el, fakePage, motionOff, rect, type Page } from "./boardPageFixtures";
import { fadeCard, flyCard, floatCard } from "./flyCard";

let page: Page;
beforeEach(() => (page = fakePage()));
afterEach(() => vi.unstubAllGlobals());

const from = rect(10, 20, 200, 100);
const to = rect(400, 20, 200, 100);
const flightOf = (node: { animations: FakeAnimation[] }): FakeAnimation =>
  node.animations[0] as FakeAnimation;

describe("flyCard", () => {
  it("CU-03: a card floats on top of the page, where it is seen, without its drag look", () => {
    const node = el("article", { style: "x" });
    node.classList.add(boardClass("ghost"), boardClass("isLifted"));
    node.style["translate"] = "5px 5px";
    node.animate([], {});
    floatCard(node, from);
    expect(node.parentElement).toBe(page.body);
    expect(node.getAnimations()).toEqual([]);
    expect([...node.classList]).toEqual([boardClass("float")]);
    expect(node.style).toEqual({ left: "10px", top: "20px", width: "200px", height: "100px" });
  });

  it("CU-03: it lands on its new card, hidden until then, which glows when it arrives", () => {
    const [node, card] = [el("article"), el("article")];
    flyCard({ node, from, isLifted: false }, { rect: to, mode: "land", card });
    const flight = flightOf(node);
    expect(card.style["visibility"]).toBe("hidden");
    expect(flight.options.duration).toBe(560);
    expect(flight.keyframes[0]).toMatchObject({ left: "10px", transform: "none" });
    expect(flight.keyframes[1]).toEqual({ offset: 0.45, transform: "scale(1.05) rotate(2.5deg)" });
    expect(flight.keyframes[2]).toMatchObject({ left: "400px", opacity: 1 });
    flight.finish();
    expect([node.parentElement, card.style["visibility"]]).toEqual([null, ""]);
    expect(card.animations).toHaveLength(1);
  });

  it("CU-17: a lifted card merges into another one, which jumps", () => {
    const [node, card] = [el("article"), el("article")];
    flyCard({ node, from: to, isLifted: true }, { rect: from, mode: "into", card, bumpEl: card });
    const flight = flightOf(node);
    expect(flight.keyframes[0]).toMatchObject({ transform: "scale(1.04) rotate(-2deg)" });
    expect(flight.keyframes[1]).toMatchObject({ transform: "scale(1.05) rotate(-2.5deg)" });
    expect(flight.keyframes[2]).toMatchObject({ left: "10px", opacity: 0 });
    expect(card.style["visibility"]).toBeUndefined();
    flight.finish();
    expect(card.animations[0]?.keyframes[1]).toMatchObject({ transform: "scale(1.4)" });
  });

  it("CU-17: into a count or a pill it shrinks to its middle; stopped, it arrives all the same", () => {
    const [node, count] = [el("article"), el("b")];
    flyCard({ node, from, isLifted: false }, { rect: rect(500, 0, 40, 20), mode: "gone", bumpEl: count });
    const flight = flightOf(node);
    expect(flight.options.duration).toBe(460);
    expect(flight.keyframes[2]).toEqual({
      ...{ left: "490px", top: "-5px", width: "60px", height: "30px" },
      ...{ opacity: 0, transform: "scale(0.6)" },
    });
    flight.cancel();
    expect([node.parentElement, count.animations.length]).toEqual([null, 1]);
  });

  it("CU-03: with nowhere to be seen, or with the animations off, the card is just there", () => {
    const [node, card] = [el("article"), el("article")];
    card.style["visibility"] = "hidden";
    page.body.append(node);
    flyCard({ node, from, isLifted: false }, { rect: rect(), mode: "land", card, bumpEl: card });
    expect([node.parentElement, card.style["visibility"], node.animations.length]).toEqual([null, "", 0]);
    motionOff(page);
    flyCard({ node, from, isLifted: false }, { rect: to, mode: "land", card });
    expect([node.animations.length, card.animations.length]).toEqual([0, 0]);
  });

  it("CU-03: a card the screen deleted shrinks where it was and goes", () => {
    const node = el("article");
    fadeCard(node, from);
    const out = flightOf(node);
    expect(out.keyframes[1]).toEqual({ opacity: 0, transform: "scale(0.85)" });
    expect(node.parentElement).toBe(page.body);
    out.finish();
    expect(node.parentElement).toBeNull();
    motionOff(page);
    fadeCard(node, from);
    expect([node.parentElement, node.animations.length]).toEqual([null, 1]);
  });
});
