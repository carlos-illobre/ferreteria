// RF-TE-09, RF-TE-10, RF-TE-11 (CU-24, ADR-0058 §2): the cursor out of its box with Esc, and what is written meanwhile.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, formHtml, host, markedId, press, seen } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  draw(formHtml);
  navigation = startNavigation(host);
});
afterEach(() => navigation.stop());

const cursor = (): string => document.activeElement?.id ?? "";
const down = (times: number): void => {
  for (let at = 0; at < times; at += 1) press("ArrowDown");
};

describe("RF-TE-09: Esc takes the cursor out", () => {
  it("the mark stays on the box, and the arrows go on from it; another Esc takes the mark away", () => {
    byId("price").focus();
    expect(press("Escape").defaultPrevented).toBe(true);
    expect([cursor(), markedId()]).toEqual(["", "price"]);
    press("ArrowDown");
    expect(markedId()).toBe("many");
    press("Escape");
    expect(markedId()).toBeUndefined();
  });

  it("with a row marked, it takes that mark away first", () => {
    byId("find").focus();
    down(1);
    press("Escape");
    expect([cursor(), markedId()]).toEqual(["find", undefined]);
    press("Escape");
    expect([cursor(), markedId()]).toEqual(["", "find"]);
  });

  it("in a window, the box first; the window hears the next one", async () => {
    let closed = 0;
    const close = ({ key }: KeyboardEvent): void => void (key === "Escape" && (closed += 1));
    document.addEventListener("keydown", close);
    document.body.insertAdjacentHTML("beforeend", '<div role="dialog"><input id="name" /></div>');
    await seen();
    byId("name").focus();
    press("Escape");
    expect([closed, markedId()]).toEqual([0, "name"]);
    press("Escape");
    expect(closed).toBe(1);
    document.removeEventListener("keydown", close);
  });

  it("not while its own list is open, nor a calendar over it, nor when the box used it", async () => {
    byId("price").focus();
    byId("price").setAttribute("aria-expanded", "true");
    press("Escape");
    expect(cursor()).toBe("price");
    byId("price").removeAttribute("aria-expanded");
    byId("price").onkeydown = (event) => event.preventDefault();
    press("Escape");
    expect(cursor()).toBe("price");
    byId("price").onkeydown = null;
    document.body.insertAdjacentHTML("beforeend", '<div role="dialog"><b data-mark>10</b></div>');
    await seen();
    byId("price").focus();
    press("Escape");
    expect(cursor()).toBe("price");
  });

  it("a box that goes away on leaving it is not marked", () => {
    byId("price").onblur = () => (byId("price").hidden = byId<HTMLInputElement>("price").disabled = true);
    byId("price").focus();
    press("Escape");
    expect([cursor(), markedId()]).toEqual(["", undefined]);
  });
});

describe("RF-TE-11: what is written with a box only marked", () => {
  it("goes to the search box, and the mark goes", () => {
    down(2);
    expect(press("7").defaultPrevented).toBe(false);
    expect([cursor(), markedId()]).toEqual(["find", undefined]);
  });

  it.each([
    ["the page already used it", () => (document.body.onkeydown = (event) => event.preventDefault())],
    ["the cursor is on a button", () => byId("save").focus()],
    ["there is no search box", () => byId("find").remove()],
  ])("not when %s", (_, before) => {
    before();
    navigation.stop();
    navigation = startNavigation(host);
    document.querySelector("#price")?.setAttribute("data-marked", "");
    const was = cursor();
    press("7");
    expect(cursor()).toBe(was);
    document.body.onkeydown = null;
  });

  it("the space goes nowhere; and with nothing marked, neither does a letter", () => {
    down(2);
    press(" ");
    expect(cursor()).toBe("");
    press("Escape");
    press("a");
    expect(cursor()).toBe("");
  });
});

describe("RF-TE-10: a window that closes after the cursor left its box", () => {
  it("does not put it back there", async () => {
    byId("price").focus();
    press("Escape");
    document.body.insertAdjacentHTML("beforeend", '<div role="dialog" id="w"><input id="name" /></div>');
    await seen();
    expect(cursor()).toBe("name");
    byId("w").remove();
    await seen();
    expect([cursor(), markedId()]).toEqual(["", "price"]);
  });
});
