// RF-TE-05, RF-TE-10 (ADR-0058 §2): a board and a calendar are walked in two directions.
// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { byId, draw, host, markedId, menuHtml, press, seen, viewsHtml } from "./pageFixtures";
import { type Navigation, startNavigation } from "./startNavigation";

let navigation: Navigation;
beforeEach(() => {
  navigation = startNavigation(host);
});
afterEach(() => navigation.stop());

// Where each one is drawn: the test's browser lays nothing out.
const place = (id: string, x: number, y: number): void => {
  byId(id).getBoundingClientRect = () => new DOMRect(x, y, 100, 40);
};
const walk = (...keys: string[]): (string | undefined)[] =>
  keys.map((key) => {
    press(key);
    return markedId();
  });

const card = (id: string): string => `<article id="${id}" data-mark="columns" tabindex="0">${id}</article>`;

describe("RF-TE-05: a board", () => {
  // Two columns, and a third far from them: a1 a2 a3 | b1 b2 | c1
  beforeEach(() => {
    draw(menuHtml + ["a1", "a2", "a3", "b1", "b2", "c1"].map(card).join(""));
    ["a1", "a2", "a3"].forEach((id, at) => place(id, 200, 50 + at * 50));
    ["b1", "b2"].forEach((id, at) => place(id, 320, 50 + at * 50));
    place("c1", 600, 50);
  });

  it("↑ and ↓ stay in the column", () => {
    expect(walk("ArrowDown", "ArrowDown", "ArrowDown", "ArrowDown")).toEqual(["a1", "a2", "a3", "a3"]);
    expect(walk("ArrowUp", "ArrowUp", "ArrowUp")).toEqual(["a2", "a1", "a1"]);
  });

  it("↑ from the top of any column goes to the tabs above the board, and ↓ comes back to it", () => {
    document.querySelector("nav")?.insertAdjacentHTML("afterend", viewsHtml);
    walk("ArrowDown", "ArrowRight");
    expect(walk("ArrowUp", "ArrowDown")).toEqual(["paid", "a1"]);
  });

  it("← and → go to the card nearest in the next column; from the first, ← goes to the menu", () => {
    walk("ArrowDown", "ArrowDown", "ArrowDown");
    expect(walk("ArrowRight", "ArrowRight", "ArrowRight")).toEqual(["b2", "c1", "c1"]);
    expect(walk("ArrowLeft", "ArrowLeft", "ArrowLeft")).toEqual(["b1", "a1", "tasks"]);
  });

  it("with nothing marked, it goes on from the card with the cursor", () => {
    byId("b1").focus();
    expect(walk("ArrowDown")).toEqual(["b2"]);
  });
});

describe("RF-TE-10: a calendar", () => {
  const day = (id: string, more = ""): string => `<button id="${id}" data-mark="grid" ${more}>${id}</button>`;

  // Two weeks of three days, over a page with a menu: d1 d2 d3 / d4 d5 d6; d6 cannot be chosen.
  const openMonth = async (chosen: string): Promise<void> => {
    draw(`${menuHtml}<button id="open">Date</button>`);
    byId("open").focus();
    press("Enter");
    const days = ["d1", "d2", "d3", "d4", "d5"].map((id) => day(id, `aria-pressed="${id === chosen}"`));
    document.body.insertAdjacentHTML(
      "beforeend",
      `<div role="dialog"><button>‹</button><p data-mark-grid>${days.join("")}${day("d6", "disabled")}</p></div>`,
    );
    ["d1", "d2", "d3", "d4", "d5", "d6"].forEach((id, at) => place(id, (at % 3) * 110, at < 3 ? 0 : 50));
    await seen();
  };

  it("opens on the chosen day; ← and → change the day, ↑ and ↓ the week", async () => {
    await openMonth("d2");
    expect(markedId()).toBe("d2");
    expect(walk("ArrowDown", "ArrowUp", "ArrowRight", "ArrowRight")).toEqual(["d5", "d2", "d3", "d4"]);
  });

  it("a calendar that puts the cursor on its day opens with it marked", async () => {
    draw(`${menuHtml}<button id="open">Date</button>`);
    byId("open").focus();
    press("Enter");
    document.body.insertAdjacentHTML("beforeend", `<div role="dialog">${day("d1")}${day("d2")}</div>`);
    byId("d2").focus();
    await seen();
    expect(markedId()).toBe("d2");
  });

  it("the days that cannot be chosen are passed over, and at the ends it stays", async () => {
    await openMonth("d3");
    expect(walk("ArrowDown", "ArrowRight", "ArrowRight", "ArrowRight")).toEqual(["d3", "d4", "d5", "d5"]);
    expect(walk("ArrowUp", "ArrowLeft", "ArrowLeft")).toEqual(["d2", "d1", "d1"]);
  });

  it("the cursor going to the marked day does not take the mark away; to another, it does", async () => {
    await openMonth("d2");
    byId("d2").focus();
    expect(markedId()).toBe("d2");
    byId("d1").focus();
    expect(markedId()).toBeUndefined();
  });
});
