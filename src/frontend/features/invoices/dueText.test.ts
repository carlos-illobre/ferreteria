// What each invoice says of its due or payment day (CU-15, RF-CO-04), and the tip of marking it paid.
import { describe, expect, it } from "vitest";
import type { SupplierInvoice } from "@shared/invoices/types";
import { dueText } from "./dueText";
import { payTip } from "./payTip";

const today = "2026-12-11";
const invoice = (dueDate: string, paidDate: string | null = null): SupplierInvoice => ({
  ...{ id: "i1", supplier: "ERPA", number: "A 1", total: 1, dueDate, paidDate },
  ...{ deliveryNote: null, receivedDate: null },
});

describe("dueText", () => {
  it.each([
    ["RF-CO-04: paid today", invoice("2026-12-20", today), "Pagada hoy"],
    ["RF-CO-04: paid another day", invoice("2026-12-20", "2026-12-05"), "Pagada el 05/12"],
    ["RF-CO-04: overdue", invoice("2026-12-09"), "Vencida hace 2 días"],
    ["RF-CO-04: due today", invoice(today), "Vence hoy"],
    ["RF-CO-04: due tomorrow", invoice("2026-12-12"), "Vence mañana"],
    ["RF-CO-04: due later", invoice("2026-12-19"), "Vence el 19/12"],
  ])("%s", (_, each, text) => {
    expect(dueText(each, today)).toBe(text);
  });

  it("RF-CO-04: marking it paid only records it; the app makes no payments", () => {
    expect(payTip).toBe("Anota que ya se pagó por fuera: la aplicación no hace pagos");
  });
});
