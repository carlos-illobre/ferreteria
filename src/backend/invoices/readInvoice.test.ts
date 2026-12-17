// Reading the photo of a supplier invoice in Facturas, against the real server (CU-15 CU-18, RF-CO-04; RF-GE-07,
// ADR-0034): the supplier read matched to the list, and the photo deleted once the invoice is saved.
import { afterEach, describe, expect, it, vi } from "vitest";
import { reader } from "@backend/reading/reader";
import { testInvoices } from "./testInvoices";

afterEach(() => {
  vi.restoreAllMocks();
});

const invoice = {
  supplier: "Bulonera Sur",
  number: "A 0003-00012345",
  total: 152300.5,
  dueDate: "2026-12-28",
  paidDate: null,
};

describe("reading an invoice's photo (CU-18)", () => {
  const readWith = async (supplier: string | null): Promise<unknown> => {
    vi.spyOn(reader, "read").mockResolvedValueOnce({
      output: { supplier, number: "A 0001-00000001", total: 1000, dueDate: "2027-01-02" },
      costUsdE6: 1000,
    });
    const answer = (await (await (await testInvoices()).readPhoto()).json()) as {
      document: { supplier: unknown };
    };
    return answer.document.supplier;
  };

  it.each([
    [
      "ADR-0034: the supplier read is the one of the list it names, without case nor accents",
      "FERROSUR S.A.",
      "Ferrosur",
    ],
    ["ADR-0034: a short name read finds the supplier", "Pinturas del oeste", "Pinturas del Oeste"],
    ["ADR-0034: a supplier not in the list is left for the user to pick", "Proveedor de prueba", null],
    ["ADR-0034: a supplier that could not be read too", null, null],
    ["ADR-0034: and a blank one", "  ", null],
  ])("%s", async (_, read, supplier) => {
    expect(await readWith(read)).toBe(supplier);
  });

  it("RF-GE-07: saved from the photo, the photo is deleted and the reading says whether it was corrected", async () => {
    const app = await testInvoices();
    const { readingId, spend } = (await (await app.readPhoto()).json()) as {
      readingId: string;
      spend: string;
    };
    expect([spend, app.files()]).toEqual(["ok", [expect.stringMatching(/\.webp$/)]]);
    await app.post("add", { ...invoice, reading: { readingId, isCorrected: true } });
    expect(app.files()).toEqual([]);
    expect(await app.db.selectFrom("ai_reading").select(["file_hash", "is_corrected"]).execute()).toEqual([
      { file_hash: null, is_corrected: 1 },
    ]);
  });
});
