// The window of a fixed cost while its receipt is read (CU-15, RF-RE-03, RF-GE-07, RF-GE-09; ADR-0034 §9).
import { afterEach, describe, expect, it, vi } from "vitest";
import * as api from "./api";
import type { ReceiptData } from "./costForm";
import { createCostForm } from "./createCostForm";

vi.mock("./mocks/api", { spy: true });
afterEach(() => void vi.clearAllMocks());

const gas = new File(["gas"], "gas.jpg");
const read: ReceiptData = {
  ...{ name: "Gas", category: "Impuestos", amount: 24600, paidOn: "2026-12-10" },
  ...{ receiptName: "gas.jpg", readingId: "r1" },
};
const settled = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

// One being read, and how it ends.
const reading = () => {
  const ends: ((answer: ReceiptData) => void)[] = [];
  vi.mocked(api.readReceipt).mockImplementationOnce(() => new Promise((resolve) => void ends.push(resolve)));
  const cost = createCostForm("2026-12-11", ["Servicios", "Impuestos"]);
  cost.patch({ name: "Antes de la foto" });
  cost.take(gas);
  return { cost, comes: () => (ends[0]?.(read), settled()) };
};

describe("the window of a fixed cost", () => {
  it("RF-RE-03: the receipt fills the form, and saved its reading goes with it, not corrected", async () => {
    const { cost, comes } = reading();
    await comes();
    expect(cost.form.value).toMatchObject({ name: "Gas", category: "Impuestos", receiptName: "gas.jpg" });
    expect(cost.toCost().reading).toEqual({ readingId: "r1", isCorrected: false });
    cost.end(true);
    expect(api.discardReading).not.toHaveBeenCalled();
  });

  it("RF-GE-09: what is typed while it is read, or after «Dejar de leer», stays; and counts as corrected", async () => {
    const { cost, comes } = reading();
    cost.patch({ amount: 100 });
    cost.reading.stop();
    cost.patch({ isRecurring: true });
    void cost.reading.read();
    await comes();
    expect(cost.form.value).toMatchObject({ name: "Gas", amount: 100, isRecurring: true });
    expect(cost.toCost().reading).toEqual({ readingId: "r1", isCorrected: true });
  });

  it("RF-GE-07: taken out, or closed, it is discarded, and what was read stays to correct it", async () => {
    const { cost, comes } = reading();
    await comes();
    cost.removeReceipt();
    expect(cost.form.value).toMatchObject({ name: "Gas", receiptName: null });
    expect([cost.reading.step.value, cost.toCost().reading]).toEqual(["none", null]);
    cost.end();
    expect(api.discardReading).toHaveBeenCalledExactlyOnceWith("r1");
  });
});
