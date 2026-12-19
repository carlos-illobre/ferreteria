// RF-GE-10, ADR-0034 §1: an invoice typed by hand from its photo while no AI is chosen is kept as an example with
// what was saved.
import { afterEach, describe, expect, it, vi } from "vitest";
import { noProviderChosen } from "@backend/reading/exampleFixtures";
import { keptAnswer } from "@backend/reading/keptAnswer";
import { testInvoices } from "./testInvoices";

afterEach(() => {
  vi.stubEnv("AI_READER", "invented");
});

describe("an invoice typed from its photo", () => {
  it("RF-GE-10: the photo is not read, and saving keeps its supplier, number, total and due day", async () => {
    noProviderChosen();
    const app = await testInvoices();
    const read = (await (await app.readPhoto()).json()) as {
      readingId: string;
      document: unknown;
      spend: string;
    };
    expect(read).toMatchObject({ document: null, spend: "notChosen" });
    const invoice = { supplier: "Ferrosur", number: "A 0002-00000123", total: 45000, dueDate: "2027-01-10" };
    await app.post("add", {
      ...invoice,
      paidDate: null,
      reading: { readingId: read.readingId, isCorrected: false },
    });
    expect(await keptAnswer(app.db, read.readingId)).toEqual(invoice);
    expect((await app.screen()).spend).toBe("notChosen");
  });
});
