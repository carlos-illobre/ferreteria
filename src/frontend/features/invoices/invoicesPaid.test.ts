// The store of Facturas (CU-15, RF-CO-04; ADR-0046 «Stores del frontend»): marking an invoice paid with
// «Deshacer», and what fails to send.
import { describe, expect, it, vi } from "vitest";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import type { SupplierInvoice } from "@shared/invoices/types";
import * as api from "./api";
import { added, failures, loaded, resetEachTest, sent } from "./invoicesTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

describe("marking an invoice paid (RF-CO-04)", () => {
  it("RF-CO-04: paid today at once, sent 5 s later; «Deshacer» takes it back unsent", async () => {
    const store = await loaded();
    store.markPaid("ERPA-A 0004-00018342");
    expect(store.all.value[0]?.paidDate).toBe("2026-12-11");
    expect(lastToast()).toMatchObject({ text: "Factura de ERPA marcada pagada", isOk: true });
    await sent();
    expect(api.markInvoicePaid).toHaveBeenCalledExactlyOnceWith("ERPA-A 0004-00018342", expect.any(String));
    store.markPaid("3GE-A 0002-00045501");
    lastToast()?.onUndo?.();
    await sent();
    expect(store.all.value[2]?.paidDate).toBeNull();
    expect(api.markInvoicePaid).toHaveBeenCalledOnce();
  });

  it("RF-CO-04: one added here is marked paid with the id the server gave it", async () => {
    const store = await loaded();
    vi.mocked(api.addInvoice).mockResolvedValueOnce({
      ...added,
      id: "from-server",
      deliveryNote: null,
      receivedDate: null,
    });
    store.add(added);
    await sent();
    store.markPaid(store.all.value[0]?.id ?? "");
    await sent();
    expect(api.markInvoicePaid).toHaveBeenCalledWith("from-server", expect.any(String));
  });

  it("CU-13 → CU-15: one received with the goods is marked paid like the rest", async () => {
    const [first] = (await api.getInvoicesData()).invoices as [SupplierInvoice];
    receivedInvoices.value = [
      { ...first, id: "received", deliveryNote: "R 0001-1", receivedDate: "2026-12-11" },
    ];
    const store = await loaded();
    store.markPaid("received");
    expect(store.all.value[0]).toMatchObject({ id: "received", paidDate: "2026-12-11" });
  });

  it("RF-CO-04: an invoice that is not there does nothing", async () => {
    const store = await loaded();
    store.markPaid("nadie");
    expect(lastToast()).toBeUndefined();
  });

  it.each(failures)("RF-GE-05: not sent (%s), it says so and «Reintentar» sends it again", async (kind) => {
    const store = await loaded();
    vi.mocked(api.markInvoicePaid).mockRejectedValueOnce(httpFailure(kind));
    store.markPaid("ERPA-A 0004-00018342");
    await sent();
    expect(lastToast()?.text).toBe("No se pudo marcar pagada la factura de ERPA");
    expect(store.all.value[0]?.paidDate).toBe("2026-12-11");
    await lastToast()?.failure?.onRetry();
    expect(api.markInvoicePaid).toHaveBeenCalledTimes(2);
  });
});
