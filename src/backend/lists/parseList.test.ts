// RF-LP-10 RF-AN-03: the rows a file lost before its parser saw them count as unread, with its own ones.
import { describe, expect, it } from "vitest";
import { parseList } from "./parseList";
import { testParser } from "./testLists";

const rows = [
  ["erpa", "Código"],
  ["A1", "Caño", 1.5],
  ["A2", "Zinc", "consultar"],
];

describe("parseList", () => {
  it("RF-AN-03: a file's lost rows are unread ones", () => {
    const parser = testParser("erpa", "ERPA");
    const unread = (lost: { lostRows?: number }[]): number =>
      parseList(
        parser,
        lost.map((sheet) => ({ name: "Lista", rows, ...sheet })),
        "lista.csv",
      ).unreadRows;
    expect(unread([{}])).toBe(1);
    expect(unread([{ lostRows: 2 }, { lostRows: 3 }, {}])).toBe(6);
  });
});
