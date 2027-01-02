// The store of an open sheet (CU-27, ADR-0059 §5): opening it, its tabs, its lines and the arrows.
import { afterEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { HttpError } from "@lib/http/HttpError";
import type { SheetTab } from "@shared/lists/sheetTypes";
import * as api from "./api";
import { createSheet, type Sheet } from "./createSheet";
import { loadSheet } from "./loadSheet";

vi.mock("./mocks/api", { spy: true });

afterEach(() => void vi.clearAllMocks());

const tabOf = (count: number, head: number | null): SheetTab => ({
  name: "Lista",
  columns: [{ at: 0, width: null }],
  rows: Array.from({ length: count }, (_, at) => ({ n: at + 1, cells: [`fila ${at}`], numbers: [] })),
  hiddenRows: 0,
  hiddenColumns: 0,
  head,
  nameColumn: null,
});
const sheetWith = (...tabs: SheetTab[]): Sheet =>
  createSheet({ supplier: "ERPA", file: "x.xlsx", when: "25/11", tabs });

describe("loadSheet", () => {
  it("RF-VP-01: the sheet asked for", async () => {
    const sheet = (await loadSheet("erpa")) as Sheet;
    expect(sheet.data.supplier).toBe("ERPA");
    expect(sheet.tab.value.name).toBe("Principal");
  });

  it("RF-VP-03: one that is not kept any more", async () => {
    expect(await loadSheet("otra")).toBe("sheet_not_found");
  });

  it("RF-VP-29: one that cannot be read", async () => {
    const unreadable = { kind: "loadFailed", status: 422, code: "sheet_unreadable", message: "" } as const;
    vi.mocked(api.getSheetView).mockRejectedValueOnce(new HttpError(unreadable));
    expect(await loadSheet("erpa")).toBe("sheet_unreadable");
  });

  it.each([httpFailure("offline"), new Error("otra cosa")])(
    "RF-GE-01: any other failure is the frame's (%s)",
    async (error) => {
      vi.mocked(api.getSheetView).mockRejectedValueOnce(error);
      await expect(loadSheet("erpa")).rejects.toBe(error);
    },
  );
});

describe("createSheet", () => {
  it("RF-LP-23: opened for a row, its tab, with that row in sight and marked until another tab", () => {
    const data = {
      supplier: "ERPA",
      file: "x.xlsx",
      when: "25/11",
      tabs: [tabOf(5, 0), { ...tabOf(9, 1), name: "Otra" }],
    };
    const sheet = createSheet(data, { tab: "Otra", row: 5 });
    expect([sheet.tabAt.value, sheet.askedRow.value, sheet.cursor.value]).toEqual([1, 4, 2]);
    sheet.chooseTab(0);
    expect([sheet.askedRow.value, sheet.cursor.value]).toEqual([null, null]);
  });

  it("RF-LP-23: a row or a tab that is not there opens it as always", () => {
    const data = { supplier: "ERPA", file: "x.xlsx", when: "25/11", tabs: [tabOf(5, 0)] };
    for (const place of [
      { tab: "Lista", row: 99 },
      { tab: "Lista", row: 1 },
      { tab: "Ya no", row: 99 },
    ]) {
      const sheet = createSheet(data, place);
      expect([sheet.tabAt.value, sheet.askedRow.value, sheet.cursor.value]).toEqual([0, null, null]);
    }
  });

  it("RF-VP-09: the lines are the rows under the header; without one, all of them", () => {
    expect(sheetWith(tabOf(5, 1)).lines.value).toEqual([2, 3, 4]);
    expect(sheetWith(tabOf(3, null)).lines.value).toEqual([0, 1, 2]);
  });

  it("RF-VP-07: another tab, with the arrows at none of its rows", () => {
    const sheet = sheetWith(tabOf(5, 0), tabOf(2, null));
    sheet.move("ArrowDown", 3);
    sheet.chooseTab(1);
    expect(sheet.lines.value).toEqual([0, 1]);
    expect(sheet.cursor.value).toBeNull();
  });

  it("RF-VP-26: the arrows, the pages, the first and the last row, never past them", () => {
    const sheet = sheetWith(tabOf(20, null));
    const after = (key: string): number | null => {
      expect(sheet.move(key, 5)).toBe(true);
      return sheet.cursor.value;
    };
    const keys = [
      "ArrowDown",
      "ArrowDown",
      "ArrowUp",
      "PageDown",
      "PageUp",
      "ArrowUp",
      "End",
      "PageDown",
      "Home",
    ];
    expect(keys.map(after)).toEqual([0, 1, 0, 5, 0, 0, 19, 19, 0]);
  });

  it("RF-VP-26: any other key, or a sheet without rows, moves nothing", () => {
    const sheet = sheetWith(tabOf(3, null));
    expect(sheet.move("a", 5)).toBe(false);
    expect(sheet.cursor.value).toBeNull();
    expect(sheetWith(tabOf(0, null)).move("ArrowDown", 5)).toBe(false);
  });
});
