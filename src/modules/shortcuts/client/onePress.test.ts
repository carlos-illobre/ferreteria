// RF-TE-13 (CU-24 part B, ADR-0058 §3): a shortcut pressed twice by mistake does one thing, and quick work loses none.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { byId, clock, draw, later, pageHtml, press, pressAlt, soon, tableOf } from "./pageFixtures";
import { startShortcuts } from "./startShortcuts";

let clicks: string[];
let place: string;
let stop: () => void;

beforeEach(() => {
  vi.spyOn(performance, "now").mockImplementation(clock);
  clicks = draw(pageHtml);
  place = "notes";
  stop = startShortcuts({
    isOn: () => true,
    table: tableOf([]),
    choices: [],
    place: () => place,
    row: () => document.querySelector("li"),
    showKeys: () => undefined,
  });
  press("Escape");
});
afterEach(() => {
  stop();
  vi.restoreAllMocks();
});

const seen = (): Promise<void> => new Promise((done) => setTimeout(done, 0));

const openWindow = async (): Promise<void> => {
  document.body.insertAdjacentHTML(
    "beforeend",
    '<div role="dialog" id="window"><button id="yes" data-shortcut="window.main">Yes</button></div>',
  );
  await seen();
};
const closeWindow = async (): Promise<void> => {
  byId("window").setAttribute("inert", "");
  await seen();
};
const after = (ms: number, key: string): boolean => {
  soon(ms);
  return pressAlt(key).defaultPrevented;
};

describe("the same key", () => {
  it("within 600 ms does nothing, and nobody else gets it; later it does", () => {
    after(1000, "p");
    expect(after(599, "p")).toBe(true);
    expect(clicks).toEqual(["save"]);
    after(600, "p");
    expect(clicks).toEqual(["save", "save"]);
  });

  it("again and again, it goes on being one", () => {
    after(1000, "p");
    for (let i = 0; i < 5; i += 1) after(400, "p");
    expect(clicks).toEqual(["save"]);
  });

  it("right after the page loads, a first key in a window opened with a key is not a second one", async () => {
    later(100 - clock());
    after(0, "p");
    await openWindow();
    byId("find").dispatchEvent(new Event("input", { bubbles: true }));
    after(50, "p");
    expect(clicks).toEqual(["save", "yes"]);
  });

  it("once its window closed, also if it took long, it does not reach the screen; another key does", async () => {
    await openWindow();
    after(1000, "p");
    later(2000);
    await closeWindow();
    after(300, "p");
    expect(clicks).toEqual(["yes"]);
    byId("window").remove();
    await openWindow();
    after(1000, "p");
    await closeWindow();
    soon(100);
    pressAlt("x");
    expect(clicks).toEqual(["yes", "yes", "delete-one"]);
  });
});

describe("what just appeared", () => {
  it.each([
    ["the mouse", () => byId("find").dispatchEvent(new Event("mousedown", { bubbles: true }))],
    ["Enter", () => press("Enter")],
  ])("opened with %s, it does not wait", async (_, open) => {
    after(1000, "p");
    open();
    await openWindow();
    after(100, "p");
    expect(clicks).toEqual(["save", "yes"]);
  });

  it("a window: no key presses its button for 600 ms, unless somebody writes in it", async () => {
    after(1000, "x");
    await openWindow();
    after(599, "p");
    expect(clicks).toEqual(["delete-one"]);
    after(1, "p");
    expect(clicks).toEqual(["delete-one", "yes"]);
    await closeWindow();
    byId("window").remove();
    await openWindow();
    byId("find").dispatchEvent(new Event("input", { bubbles: true }));
    after(100, "p");
    expect(clicks).toEqual(["delete-one", "yes", "yes"]);
  });

  it("a screen: counted since its buttons are on the page, however long it took", async () => {
    after(1000, "p");
    byId("done").remove();
    place = "tasks";
    await seen();
    later(3000);
    document.body.insertAdjacentHTML(
      "beforeend",
      '<button id="done" data-shortcut="tasks.done">Done</button>',
    );
    await seen();
    after(500, "k");
    expect(clicks).toEqual(["save"]);
    after(700, "k");
    expect(clicks).toEqual(["save", "done"]);
  });

  it("what is harmless and what only moves the cursor never wait", async () => {
    place = "tasks";
    await seen();
    place = "notes";
    await seen();
    after(10, "i");
    after(10, "i");
    after(10, "b");
    after(10, "l");
    expect(clicks).toEqual(["hide", "hide"]);
    expect(document.activeElement).toBe(byId("discard"));
  });
});

it("another key on the same screen does its own at once", () => {
  after(1000, "x");
  after(10, "p");
  expect(clicks).toEqual(["delete-one", "save"]);
});
