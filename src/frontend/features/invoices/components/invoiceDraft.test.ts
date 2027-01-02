// The review form of a supplier invoice (CU-15, RF-CO-04; RF-GE-07 to RF-GE-09, ADR-0024): what the photo says,
// what is saved and whether the user corrected it.
import { describe, expect, it } from "vitest";
import type { ReadInvoice } from "../api";
import { besideButton } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { blankDraft, draftOf, draftProblems, filledDraft, invoiceOf } from "./invoiceDraft";

const today = "2026-12-11";
const read: ReadInvoice = {
  readingId: "r1",
  supplier: "IXNOVA",
  number: "A 0012-00093402",
  total: 487320,
  dueDate: "2027-01-02",
};

describe("the review form", () => {
  it("RF-CO-04: what the photo says, to be paid, today as the payment day", () => {
    expect(draftOf(read, today)).toEqual({
      ...{ supplier: "IXNOVA", number: "A 0012-00093402", total: 487320, dueDate: "2027-01-02" },
      ...{ isPaid: false, paidDate: today },
    });
  });

  it("ADR-0034: what could not be read stays empty, the due day today, for the user to fill", () => {
    const unread = { readingId: "r1", supplier: null, number: null, total: null, dueDate: null };
    expect(draftOf(unread, today)).toEqual(blankDraft(today));
  });

  it("RF-GE-09: read with the form open, what the person typed stays and the rest is filled", () => {
    const blank = blankDraft(today);
    expect(filledDraft(blank, read, today)).toEqual(draftOf(read, today));
    const typed = { ...blank, number: "B 1", total: 5, isPaid: true, paidDate: "2026-12-01" };
    expect(filledDraft(typed, read, today)).toEqual({ ...typed, supplier: "IXNOVA", dueDate: "2027-01-02" });
    const other = { ...blank, supplier: "ERPA", dueDate: "2026-12-30" };
    expect(filledDraft(other, read, today)).toEqual({
      ...other,
      ...{ number: read.number, total: read.total },
    });
  });

  it.each([
    ["RF-CO-04: read whole, it can be saved", draftOf(read, today), null],
    ["RF-CO-04: without supplier, not yet", { ...draftOf(read, today), supplier: "" }, "Falta el proveedor."],
    ["RF-CO-04: without number, not yet", { ...draftOf(read, today), number: "  " }, "Falta el número."],
    ["RF-GE-09: by hand, empty, not yet", blankDraft(today), "Faltan el proveedor, el número y el total."],
    [
      "RF-GE-09: by hand, without total, not yet",
      { ...blankDraft(today), supplier: "ERPA", number: "A 1" },
      "Falta el total.",
    ],
  ])("%s", (_, draft, said) => {
    expect(besideButton(draftProblems(draft))).toBe(said);
  });
});

describe("what is saved", () => {
  it("RF-GE-07: as read, with its reading, not corrected", () => {
    expect(invoiceOf(draftOf(read, today), read, today)).toEqual({
      ...{ supplier: "IXNOVA", number: "A 0012-00093402", total: 487320, dueDate: "2027-01-02" },
      ...{ paidDate: null, reading: { readingId: "r1", isCorrected: false } },
    });
  });

  it.each([
    ["the supplier", { supplier: "ERPA" }],
    ["the number", { number: "A 0012-00093403" }],
    ["the total", { total: 487000 }],
    ["the due day", { dueDate: "2027-01-03" }],
  ])("ADR-0024: changing %s counts as corrected", (_, change) => {
    expect(invoiceOf({ ...draftOf(read, today), ...change }, read, today).reading?.isCorrected).toBe(true);
  });

  it("RF-CO-04: already paid, with the day it was paid; the number without spaces around", () => {
    const draft = { ...draftOf(read, today), number: " A 1 ", isPaid: true, paidDate: "2026-12-09" };
    expect(invoiceOf(draft, read, today)).toMatchObject({ number: "A 1", paidDate: "2026-12-09" });
  });

  it("RF-GE-08 RF-GE-09: typed by hand there is no reading; an empty total is 0", () => {
    expect(invoiceOf(blankDraft(today), null, today)).toMatchObject({ total: 0, reading: null });
    expect(invoiceOf(draftOf(read, today), { ...read, readingId: null }, today).reading).toBeNull();
  });
});
