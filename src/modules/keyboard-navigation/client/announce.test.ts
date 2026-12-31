// RF-TE-15 (ADR-0058 §2)
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, menuHtml, press, rowsHtml, host, seen, tabsHtml, viewsHtml } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  draw(menuHtml + tabsHtml + rowsHtml);
  navigation = startNavigation(host);
});
afterEach(() => navigation.stop());

const said = (): string | null | undefined => document.querySelector("[data-keyboard-said]")?.textContent;
const pointed = (): string | null => byId("find").getAttribute("aria-activedescendant");

describe("RF-TE-15: a screen reader hears what is marked", () => {
  it("in the menu, the tabs and the rows: its name and its place", () => {
    press("ArrowDown");
    expect(said()).toBe("One, 1 of 2");
    press("ArrowLeft");
    expect(said()).toBe("Tasks, 2 of 2");
    press("ArrowRight");
    expect(said()).toBe("Later, 2 of 2");
    press("Escape");
    expect(said()).toBe("");
  });

  it("in tabs inside the screen, its place among its own", () => {
    byId("find").insertAdjacentHTML("beforebegin", viewsHtml);
    press("ArrowLeft");
    press("ArrowDown");
    expect(said()).toBe("Paid, 2 of 2");
  });

  it("by its label when it has one, else its text, not too long", () => {
    byId("one").setAttribute("aria-label", "First note");
    byId("two").textContent = `  Two \n ${"long ".repeat(60)}`;
    press("ArrowDown");
    expect(said()).toBe("First note, 1 of 2");
    press("ArrowDown");
    expect(said()).toMatch(/^Two long long/);
    expect(said()?.length).toBeLessThan(140);
  });

  it("a box, by its label or by what it shows when empty", () => {
    const boxes = '<label for="price">Price</label><input id="price" /><input placeholder="Your city" />';
    byId("pay").insertAdjacentHTML("beforebegin", boxes);
    press("ArrowUp");
    press("ArrowDown");
    expect(said()).toMatch(/^Price/);
    press("ArrowDown");
    expect(said()).toMatch(/^Your city/);
  });

  it("of a long table drawn a few rows at a time, how many there are, its heading aside", () => {
    document.querySelector("ul")?.setAttribute("aria-rowcount", "7001");
    press("ArrowDown");
    expect(said()).toBe("One, 1 of 7000");
  });

  it("in a window, its place in it", async () => {
    press("ArrowDown");
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div role="menu"><p data-mark>Cash</p><p data-mark>Card</p><p data-mark>Account</p></div>',
    );
    await seen();
    expect(said()).toBe("Cash, 1 of 3");
  });

  it("a box that handles the list points to the row, and nothing else is said", () => {
    (document.querySelector("ul") as HTMLElement).id = "list";
    byId("two").removeAttribute("id");
    byId("find").setAttribute("aria-controls", "gone list");
    byId("find").focus();
    press("ArrowDown");
    expect([pointed(), said()]).toEqual(["one", ""]);
    press("ArrowDown");
    expect(document.getElementById(pointed() ?? "")?.textContent).toBe("Two");
    press("ArrowLeft");
    expect([pointed(), said()]).toEqual([null, "Tasks, 2 of 2"]);
  });

  it("stopped, the region goes away", () => {
    navigation.stop();
    expect(said()).toBeUndefined();
  });
});
