// The window of an invoice while its photo is read, and by hand (CU-15, RF-CO-04, RF-GE-07 to RF-GE-09; ADR-0034 §9).
import { afterEach, describe, expect, it, vi } from "vitest";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import * as api from "./api";
import { blankDraft } from "./components/invoiceDraft";
import { createInvoiceForm } from "./createInvoiceForm";

vi.mock("./mocks/api", { spy: true });
afterEach(() => {
  vi.clearAllMocks();
  aiSpend.value = "ok";
});

const today = "2026-12-11";
const photo = new Blob(["factura"]);
const read = {
  ...{ readingId: "r1", supplier: "IXNOVA", number: "A 1", total: 100, dueDate: "2027-01-02" },
};

// One being read, and how it ends.
const reading = () => {
  const ends: ((answer: typeof read) => void)[] = [];
  const fails: ((error: Error) => void)[] = [];
  vi.mocked(api.readInvoice).mockImplementationOnce(
    () =>
      new Promise((resolve, reject) => {
        ends.push(resolve);
        fails.push(reject);
      }),
  );
  const form = createInvoiceForm(today);
  const done = form.reading.read(photo);
  return {
    form,
    ends: () => (ends[0]?.(read), done),
    fails: () => (fails[0]?.(new Error("no answer")), done),
  };
};

describe("the window of an invoice", () => {
  it("RF-CO-04: what was read fills the form; another photo takes its place", async () => {
    const { form, ends } = reading();
    expect(form.draft.value).toBeNull();
    await ends();
    expect(form.draft.value).toMatchObject({ supplier: "IXNOVA", total: 100 });
    form.again();
    expect([form.draft.value, form.reading.step.value]).toEqual([null, "none"]);
    expect(api.discardReading).toHaveBeenCalledExactlyOnceWith("r1");
  });

  it("RF-GE-09: «Dejar de leer» opens the form by hand; read on, what was typed stays", async () => {
    const { form, ends } = reading();
    form.stop();
    expect([form.draft.value, form.reading.step.value]).toEqual([blankDraft(today), "stopped"]);
    form.draft.value = { ...blankDraft(today), number: "B 7" };
    const retried = form.reading.read();
    await ends();
    await retried;
    expect(form.draft.value).toMatchObject({ number: "B 7", supplier: "IXNOVA", total: 100 });
    expect(api.readInvoice).toHaveBeenCalledTimes(1);
    form.stop();
    expect(form.draft.value).toMatchObject({ number: "B 7" });
  });

  it("RF-GE-09: not read, «Cargar a mano» goes on without the photo", async () => {
    const { form, fails } = reading();
    await fails();
    expect([form.draft.value, form.reading.step.value]).toEqual([null, "failed"]);
    form.manual();
    expect([form.draft.value, form.reading.photo.value]).toEqual([blankDraft(today), null]);
  });

  it("RF-GE-07: closed, it is discarded; saved, not", async () => {
    const closed = reading();
    await closed.ends();
    closed.form.end();
    expect([closed.form.draft.value, vi.mocked(api.discardReading).mock.calls]).toEqual([null, [["r1"]]]);
    const saved = reading();
    await saved.ends();
    saved.form.end(true);
    expect(api.discardReading).toHaveBeenCalledTimes(1);
  });

  it("RF-GE-08: with the month's cap used up, it opens on the form by hand", () => {
    aiSpend.value = "over";
    expect(createInvoiceForm(today).draft.value).toEqual(blankDraft(today));
  });
});
