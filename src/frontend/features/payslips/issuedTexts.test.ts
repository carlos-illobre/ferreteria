// RF-RS-29 RF-RS-33 RF-RS-43 RF-RS-44: the list's search and filters, the days and months of the last deposit, and how an issued receipt is
// called.
import { describe, expect, it } from "vitest";
import type { ReceiptsData } from "@shared/payslips/types";
import * as api from "./api";
import { depositDates } from "./depositDates";
import { receiptFileName } from "./receiptFileName";
import { receiptSearch, type StateFilter } from "./receiptSearch";
import { subtitleOf } from "./subtitleOf";

describe("the list (RF-RS-43)", () => {
  const search = async (query: string, state: StateFilter = "all") =>
    receiptSearch((await api.getReceipts()).receipts, { query, state });
  const idsOf = (receipts: ReceiptsData["receipts"]): string[] => receipts.map(({ id }) => id);

  it("RF-RS-43: by person, by month in figures or in words, and by business", async () => {
    expect(idsOf((await search("ana ejem")).shown)).toEqual(["ana-12", "ana-11"]);
    expect(idsOf((await search("bruno 11/2026")).shown)).toEqual(["bruno-10"]);
    expect(idsOf((await search("diciembre")).shown)).toEqual(["ana-12", "bruno-12", "carla-12"]);
    expect((await search("tornillo")).shown).toHaveLength(7);
    expect((await search("nadie")).shown).toEqual([]);
  });

  it("RF-RS-44: by state, with how many of what was looked for there are; signed or not are two", async () => {
    const countsOf = async (query: string): Promise<string[]> =>
      (await search(query)).options.map(({ label, count }) => `${label} ${count}`);
    expect(await countsOf("")).toEqual([
      ...["Todos 7", "Borradores 1", "Para revisar 1", "Aprobados 0"],
      ...["Falta la firma 2", "Firmados 2", "Anulados 1"],
    ]);
    expect((await countsOf("carla")).slice(0, 2)).toEqual(["Todos 3", "Borradores 1"]);
    expect(idsOf((await search("", "issued")).shown)).toEqual(["ana-12", "bruno-10"]);
    expect(idsOf((await search("carla", "signed")).shown)).toEqual(["carla-09"]);
  });
});

describe("the last deposit of contributions (RF-RS-29, RF-RS-33)", () => {
  const { min, monthsFor, usualMonth } = depositDates("2026-12");

  it("RF-RS-29: some months late, never a year", () => {
    expect(min).toBe("2026-01-01");
    expect(monthsFor("2026-03-10")).toEqual(["2026-03", "2026-02", "2026-01"]);
    expect(monthsFor("2027-01-04").at(0)).toBe("2027-01");
  });

  it("RF-RS-33: it is of the month before, unless there is no other", () => {
    expect([usualMonth("2026-12-10"), usualMonth("2026-01-10")]).toEqual(["2026-11", "2026-01"]);
  });
});

it("RF-RS-43: its file and its windows say whose it is, of which month and its number", async () => {
  const issued = await api.getReceipt("ana-12");
  expect(receiptFileName({ ...issued, employeeName: 'Ejemplo, "Ana"' })).toBe(
    "Recibo 00000012 - -Ana- Ejemplo - 12-2026.pdf",
  );
  expect(subtitleOf(issued)).toBe("Ana Ejemplo · 12/2026 · N.º 12");
  expect(subtitleOf(await api.getReceipt("bruno-12"))).toBe("Bruno Ejemplo · 12/2026");
});
