// RF-LP-22 ADR-0067 §5: what of two readings counts: all of it but the tabs and the columns nothing was taken from.
import { expect, it } from "vitest";
import { checkReaders, type ReadersCheck, type ReadersToCheck } from "./checkReaders";
import type { OtherTab, RawTab } from "./rawTypes";

const tab = (name: string, price: number): RawTab => ({
  name,
  merges: [],
  rows: [[1, [[0, price, "General"]]]],
});
const other = (name: string, price: number, hidden = false): OtherTab => ({
  ...{ name, merges: [], rows: [[1, [[0, price, 0]]]] },
  ...{ hidden, hiddenRows: [], hiddenColumns: [] },
});
const seen = (name: string) => ({
  ...{
    name,
    columns: [{ at: 0, letter: "A", title: null, isNumber: true }],
    hiddenRows: 0,
    hiddenColumns: 0,
  },
  rows: [{ n: 1, cells: ["1"], numbers: [0] }],
});
const check = (mine: RawTab[], theirs: OtherTab[], more: Partial<ReadersToCheck> = {}): ReadersCheck =>
  checkReaders({
    ...{
      raw: mine,
      seen: mine.map(({ name }) => seen(name)) as never,
      leftColumns: [],
      left: [],
      rulings: [],
    },
    other: { kind: "read", text: JSON.stringify({ tabs: theirs, formats: ["General"] }) } as never,
    ...more,
  });

it("RF-LP-22: a number that is another one counts, unless its tab is no table of the recipe", () => {
  const [mine, theirs] = [[tab("Notas", 1)], [other("Notas", 2)]];
  const row = { sheet: "Notas", row: 1, cells: [] };
  expect(check([tab("Notas", 1)], [other("Notas", 1)]).kind).toBe("same");
  expect(check(mine, theirs)).toMatchObject({ kind: "differ", count: 1 });
  expect(check(mine, theirs, { left: [{ ...row, why: "outside" }] }).kind).toBe("differ");
  expect(check(mine, theirs, { left: [{ ...row, why: "sheet" }] }).kind).toBe("same");
});

it("RF-LP-22: cells joined that only one of them joins count", () => {
  const merges: [number, number, number, number][] = [[1, 0, 2, 0]];
  const joined = { one: "unida con otras", other: null };
  expect(check([{ ...tab("L", 1), merges }], [other("L", 1)])).toMatchObject({ first: joined });
  expect(check([tab("L", 1)], [{ ...other("L", 1), merges }])).toMatchObject({ first: { one: null } });
});

it("RF-LP-22: a tab only one of them has counts; one both say is hidden is compared all the same", () => {
  expect(check([], [other("Extra", 1)])).toMatchObject({
    kind: "differ",
    first: { tab: "Extra", one: null },
  });
  expect(check([tab("Extra", 1)], [])).toMatchObject({ first: { tab: "Extra", other: null } });
  const hidden = { seen: [] };
  expect(check([tab("Oculta", 1)], [other("Oculta", 1, true)], hidden).kind).toBe("same");
  expect(check([tab("Oculta", 1)], [other("Oculta", 3, true)], hidden).kind).toBe("differ");
});
