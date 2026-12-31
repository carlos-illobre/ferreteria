// RF-TE-38 (ADR-0058 §8): each id of the table has its button in some screen, and no button carries an id that is not in
// the table. A window's main button is always «window.main».
import { expect, it } from "vitest";
import { keyTable } from "./keyTable";

const pieces: Record<string, string> = import.meta.glob("../../**/*.{ts,tsx}", {
  eager: true,
  query: "?raw",
  import: "default",
});
const code = Object.entries(pieces)
  .filter(([file]) => !/\.test\.ts$|\/domain\/Shortcuts\/|\/shortcuts\//.test(file) && !file.startsWith("./"))
  .map(([, text]) => text)
  .join("\n");

// data-shortcut="sell.charge", shortcut: "count.writeOff", viewShortcut="orders.view"…
const carried = new Set(
  [...code.matchAll(/hortcut(?:=|: )[^\n]*?"([a-z-]+\.[a-zA-Z0-9]+)"/g)].map(([, id]) => id),
);
const ids = keyTable.flatMap(({ actions }) => actions.map(({ id }) => id));
// They have no button of their own (joinShortcuts), or their id is made of a number (frameSetup).
const without = [
  "app.menu",
  "app.more",
  "app.tab1",
  "app.tab2",
  "app.tab3",
  "app.tab4",
  "app.tab5",
  "app.tab6",
  "app.tab7",
];

it("RF-TE-38: every action of the table has its button", () => {
  expect(ids.filter((id) => !carried.has(id) && !without.includes(id))).toEqual([]);
});

it("RF-TE-38: every button's id is in the table", () => {
  expect([...carried].filter((id) => id !== "window.main" && !ids.includes(String(id)))).toEqual([]);
});
