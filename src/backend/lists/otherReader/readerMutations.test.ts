// RF-LP-22 ADR-0067 §5: the two programs made to differ, over 500 times and always the same ones: whatever the list takes from a cell, a difference in it
// makes it wait. And real files that each one reads in its own way, with a wrong price that no other control sees.
import { beforeAll, describe, expect, it } from "vitest";
import * as xlsx from "xlsx";
import { sheetJob } from "../apart/sheetJob";
import type { ReadSheet, SheetJobInput } from "../apart/jobTypes";
import { inForceOfProducts } from "../settle/askingFixtures";
import { readBoth, sampleBytes, samples, type Sample } from "../settle/fileFixtures";
import { seeded } from "../settle/mutations";
import type { Random } from "../settle/sheetChanges";
import { otherReading, type OtherReading } from "./otherReading";
import type { OtherBook, OtherTab, RawCell } from "./rawTypes";

const readWith = (
  { recipe, rulings, file, name }: Sample,
  bytes: Uint8Array,
  given: Pick<SheetJobInput, "other"> & Partial<SheetJobInput>,
): ReadSheet => {
  const recipes = [{ id: "r", formatId: name.toLowerCase(), recipe, second: recipe, rulings }];
  const input = { fileName: file, recipes, inForce: {}, rulings: [], isByReader: false, isDraft: false };
  const answer = sheetJob({ ...input, ...readBoth(bytes), ...given });
  return (answer as Extract<typeof answer, { kind: "read" }>).sheet;
};

interface Target {
  tab: OtherTab;
  book: OtherBook;
  // A cell a product was read from, and its row in the tab.
  row: [number, RawCell<number>[]];
  cell: RawCell<number>;
}
type Damage = (target: Target) => void;

const changed = ([column, value, format]: RawCell<number>): RawCell<number> =>
  typeof value === "number" ? [column, value + 0.01, format as number] : [column, `${String(value)}0`];
const replace = ({ row: [, cells], cell }: Target, by: RawCell<number>[]): void =>
  void cells.splice(cells.indexOf(cell), 1, ...by);

const damages: Record<string, Damage> = {
  "another value": (target) => replace(target, [changed(target.cell)]),
  "a number as a text, or the other way round": (target) => {
    const [column, value] = target.cell;
    replace(target, [typeof value === "number" ? [column, String(value)] : [column, 7, 0]]);
  },
  "nothing in it": (target) => replace(target, []),
  "the cell one column away": (target) => {
    const [, value, format] = target.cell;
    replace(target, [[90, value, format] as RawCell<number>]);
  },
  "another currency in its format": (target) => {
    target.book.formats.push('"U$S" #,##0.00');
    replace(target, [[target.cell[0], 100, target.book.formats.length - 1]]);
  },
  "its row hidden": ({ tab, row }) => void tab.hiddenRows.push(row[0]),
  "its column hidden": ({ tab, cell }) => void tab.hiddenColumns.push([cell[0], cell[0]]),
  "its tab hidden": ({ tab }) => void (tab.hidden = true),
  "its row one further down": ({ tab, row }) =>
    tab.rows.slice(tab.rows.indexOf(row)).forEach((one) => (one[0] += 1)),
  "its row missing": ({ tab, row }) => void tab.rows.splice(tab.rows.indexOf(row), 1),
  "the cell merged with the next one": ({ tab, row: [row], cell: [column] }) =>
    void tab.merges.push([row, column, row, column + 1]),
  "the tabs in another order": ({ book, tab }) =>
    void book.tabs.unshift({ ...tab, name: "Otra", rows: [[1, [[0, "x"]]]] }),
};

const rounds = 15;

const targetOf = (text: string, sheet: ReadSheet, random: Random): Target => {
  const book = JSON.parse(text) as OtherBook;
  const product = sheet.products[
    Math.floor(random() * sheet.products.length)
  ] as ReadSheet["products"][number];
  const places = product.place as NonNullable<typeof product.place>;
  const columns = [
    ...(places.columns.code ?? []),
    ...(places.price?.cells ?? []).map(({ column }) => column),
  ];
  const column = columns[Math.floor(random() * columns.length)];
  const tab = book.tabs.find(({ name }) => name === product.sheet) as OtherTab;
  const row = tab.rows.find(([at]) => at === places.row) as Target["row"];
  return { book, tab, row, cell: row[1].find(([at]) => at === column) as RawCell<number> };
};

describe.each(samples)("the two programs over $name's sample", { timeout: 120_000 }, (sample) => {
  let text = "";
  beforeAll(async () => {
    const other = await otherReading(sampleBytes(sample), "xlsx");
    text = (other as Extract<OtherReading, { kind: "read" }>).text;
  });

  it("RF-LP-22: 180 differences, in cells a product was read from: every one makes it wait", () => {
    const bytes = sampleBytes(sample);
    const whole = readWith(sample, bytes, { other: { kind: "read", text } });
    expect(whole.readers).toEqual({ kind: "same" });
    const missed = Object.entries(damages).flatMap(([name, damage], index) =>
      Array.from({ length: rounds }, (_, round) => {
        const target = targetOf(text, whole, seeded(index * 1000 + round));
        damage(target);
        const other: OtherReading = { kind: "read", text: JSON.stringify(target.book) };
        return readWith(sample, bytes, { other }).readers.kind === "differ" ? [] : [`${name} ${round}`];
      }).flat(),
    );
    expect(missed).toEqual([]);
  });
});

describe("a wrong price only one program sees", { timeout: 30_000 }, () => {
  const [erpa] = samples as [Sample];
  const { code, price } = erpa.columns;

  // The price of a row is left under a merged cell, and the one seen is the other's.
  const merged = (): Uint8Array => {
    const book = xlsx.read(sampleBytes(erpa), { cellNF: true, cellStyles: true });
    const sheet = book.Sheets[erpa.tab] as xlsx.WorkSheet;
    sheet["!merges"] = [{ s: { r: 5, c: price - 1 }, e: { r: 5, c: price } }];
    return xlsx.write(book, { type: "buffer", bookType: "xlsx" }) as Uint8Array;
  };

  it("RF-LP-22: a price left under a merged cell, which Excel does not show", async () => {
    const bytes = merged();
    const other = await otherReading(bytes, "xlsx");
    const { products } = readWith(erpa, sampleBytes(erpa), { other: null });
    const sheet = readWith(erpa, bytes, { other, inForce: { ERPA: inForceOfProducts(products) } });
    // No other control sees it.
    expect(sheet.causeKinds).toEqual([]);
    expect(sheet.readers).toMatchObject({ kind: "differ", first: { row: 6, column: price, other: null } });
  });

  it("RF-LP-22: what the list does not take may differ: a column nobody reads; a tab, once a person said it is not needed", async () => {
    const bytes = sampleBytes(erpa);
    const { text } = (await otherReading(bytes, "xlsx")) as Extract<OtherReading, { kind: "read" }>;
    const book = JSON.parse(text) as OtherBook;
    expect(readWith(erpa, bytes, { other: null }).readers).toEqual({ kind: "trial" });
    const used = new Set([code, price]);
    const [, cells] = book.tabs[0]?.rows[3] as [number, RawCell<number>[]];
    const kinds = cells.map((cell, at) => {
      const other = JSON.parse(text) as OtherBook;
      (other.tabs[0]?.rows[3]?.[1] as RawCell<number>[]).splice(at, 1, changed(cell));
      return [
        cell[0],
        readWith(erpa, bytes, { other: { kind: "read", text: JSON.stringify(other) } }).readers.kind,
      ];
    });
    expect(kinds.filter(([column]) => used.has(Number(column))).every(([, kind]) => kind === "differ")).toBe(
      true,
    );
    expect(kinds.some(([, kind]) => kind === "same")).toBe(true);
  });

  it("RF-LP-22: without the second program, it is never the same", () => {
    const { readers } = readWith(erpa, sampleBytes(erpa), { other: { kind: "failed", why: "noPython" } });
    expect(readers).toEqual({ kind: "failed", why: "noPython" });
  });
});
