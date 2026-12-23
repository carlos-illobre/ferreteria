// Tests only: the store of Facturas loaded from the mocks, with what its tests look at (ADR-0046 «Stores del
// frontend»). The mock backend keeps what it saves; here nothing is kept, so each test starts from the same
// invoices.
import { afterEach, beforeEach, vi } from "vitest";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import type { AddInvoice } from "@shared/invoices/types";
import * as api from "./api";
import { createInvoices } from "./createInvoices";
import type { InvoicesStore } from "./InvoicesContext";
import { invoicesActions } from "./invoicesActions";

export const loaded = async (): Promise<InvoicesStore> => {
  const invoices = createInvoices(await api.getInvoicesData());
  return { ...invoices, ...invoicesActions(invoices) };
};
export const added: AddInvoice = {
  supplier: "3GE",
  number: "A 0002-00046000",
  total: 120000,
  dueDate: "2026-12-30",
  paidDate: null,
  reading: { readingId: "r1", isCorrected: false },
};
export const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];
// The 5 s of «Deshacer» go by: what was done is sent.
export const sent = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(5000);
};

// Each test file of the store calls it once, after vi.mock("./mocks/api", { spy: true }).
export const resetEachTest = (): void => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(api.addInvoice).mockResolvedValue({
      ...added,
      id: "saved",
      deliveryNote: null,
      receivedDate: null,
    });
    vi.mocked(api.markInvoicePaid).mockResolvedValue({});
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    toastList.value = [];
    receivedInvoices.value = [];
    waitingSends.clear();
  });
};
