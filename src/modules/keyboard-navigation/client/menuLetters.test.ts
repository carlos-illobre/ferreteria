// RF-TE-18, RF-TE-19 (ADR-0058 §2)
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { alone, byId, draw, host, markedId, menuHtml, press, rowsHtml, seen } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
let told: boolean[];
let clicks: string[];
let onMenu: (isIn: boolean) => void;
beforeEach(() => {
  told = [];
  onMenu = () => undefined;
  clicks = draw(menuHtml + rowsHtml);
  navigation = startNavigation({
    ...host,
    onMenu: (isIn) => {
      told.push(isIn);
      onMenu(isIn);
    },
  });
});
afterEach(() => navigation.stop());

const drawn = (): Promise<unknown> => new Promise((resolve) => requestAnimationFrame(resolve));

describe("RF-TE-18: to the menu", () => {
  it("marks the open section, takes the cursor out of its box and says it is there", () => {
    byId("find").focus();
    navigation.toMenu();
    expect(markedId()).toBe("tasks");
    expect(document.activeElement).toBe(document.body);
    expect(told).toEqual([true]);
  });

  it("a letter alone opens its section, in capitals too; one of none does nothing", async () => {
    navigation.toMenu();
    expect(press("x").defaultPrevented).toBe(true);
    await alone();
    press("N");
    await alone();
    press("n", null, { repeat: true });
    await alone();
    expect(clicks).toEqual(["notes"]);
  });

  it("RF-TE-14: a code a reader types there opens nothing, not even with its first letter", async () => {
    navigation.toMenu();
    for (const key of ["n", "7", " ", "t", "Enter"]) press(key);
    await alone();
    expect(clicks).toEqual([]);
    expect(markedId()).toBe("tasks");
  });

  it("out of the menu before its moment, the letter opens nothing", async () => {
    navigation.toMenu();
    press("n");
    byId("pay").dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    await alone();
    navigation.toMenu();
    press("n");
    navigation.stop();
    await alone();
    expect(clicks).toEqual([]);
  });

  it("Esc goes back: the cursor to its box and the mark to its row", () => {
    byId("find").focus();
    press("ArrowDown");
    navigation.toMenu();
    press("Escape");
    expect(document.activeElement).toBe(byId("find"));
    expect(markedId()).toBe("one");
    expect(told).toEqual([true, false]);
  });

  it("if that row is gone, only the cursor goes back", () => {
    byId("find").focus();
    press("ArrowDown");
    navigation.toMenu();
    byId("one").remove();
    press("Escape");
    expect(document.activeElement).toBe(byId("find"));
    expect(markedId()).toBeUndefined();
  });

  it("without a box to go back to, Esc only takes the mark away", () => {
    navigation.toMenu();
    press("Escape");
    expect(markedId()).toBeUndefined();
  });

  it("an arrow right after stays: the mark does not go back to the open section", async () => {
    navigation.toMenu();
    press("ArrowUp");
    await drawn();
    expect(markedId()).toBe("notes");
  });

  it("when the page shows more sections, it goes to the open one among them", async () => {
    byId("tasks").removeAttribute("aria-current");
    onMenu = () =>
      byId("notes").insertAdjacentHTML("afterend", '<b id="more" data-mark aria-current="true"></b>');
    navigation.toMenu();
    expect(markedId()).toBe("notes");
    await drawn();
    expect(markedId()).toBe("more");
  });

  it("gone from the menu before that, it stays gone", async () => {
    navigation.toMenu();
    press("Escape");
    await drawn();
    expect(markedId()).toBeUndefined();
  });

  it("if the page takes its menu away, nothing breaks", async () => {
    onMenu = () => document.querySelector("nav")?.remove();
    navigation.toMenu();
    await drawn();
    expect(markedId()).toBeUndefined();
  });

  it("with a window open, or without a menu, it does nothing", () => {
    document.body.insertAdjacentHTML("beforeend", '<div role="dialog" id="window">?</div>');
    navigation.toMenu();
    byId("window").remove();
    expect(markedId()).toBeUndefined();
    draw(rowsHtml);
    byId("find").focus();
    navigation.toMenu();
    expect(document.activeElement).toBe(byId("find"));
  });

  it("with the arrows and the cursor in a box, a letter is written in it", () => {
    byId("find").focus();
    press("ArrowLeft");
    expect(markedId()).toBe("tasks");
    expect(press("n").defaultPrevented).toBe(false);
    expect([clicks, told]).toEqual([[], []]);
  });
});

describe("RF-TE-19: the letters of a menu over the page", () => {
  it("choose, though the cursor is still in a box, and nothing is written behind", async () => {
    byId("find").focus();
    document.body.insertAdjacentHTML(
      "beforeend",
      '<div role="menu"><b id="photo" data-mark data-key="P"></b><b id="off" data-key="O" disabled></b></div>',
    );
    await seen();
    expect(press("z").defaultPrevented).toBe(true);
    await alone();
    press("o");
    await alone();
    press("p");
    await alone();
    expect(clicks).toEqual(["photo"]);
  });

  it("a menu without letters leaves them to the page", () => {
    document.body.insertAdjacentHTML("beforeend", '<div role="menu"><b data-mark></b></div>');
    expect(press("p").defaultPrevented).toBe(false);
  });
});
