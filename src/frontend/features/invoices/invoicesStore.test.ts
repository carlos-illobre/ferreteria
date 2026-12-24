// The store of Facturas (CU-15, RF-CO-04; ADR-0046 «Stores del frontend»): the invoices and their filter, and
// saving one with «Deshacer» and what fails to send.
import { h } from "preact";
import { describe, expect, it, vi } from "vitest";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { httpFailure } from "@lib/http/httpFailure";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import type { SupplierInvoice } from "@shared/invoices/types";
import * as api from "./api";
import { createInvoices } from "./createInvoices";
import { InvoicesContext, type InvoicesStore } from "./InvoicesContext";
import { added, failures, loaded, resetEachTest, sent } from "./invoicesTestStore";
import { useInvoices } from "./useInvoices";
import { useShown } from "./useShown";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const shownIn = (store: InvoicesStore): string[] =>
  runHook(useShown, (inner) => h(InvoicesContext.Provider, { value: store }, inner)).map(
    ({ number }) => number,
  );

describe("the invoices", () => {
  it("RF-CO-04: «Para pagar» holds the overdue ones too; «Vencidas» and «Pagadas» their own", async () => {
    const store = await loaded();
    expect(shownIn(store)).toEqual([
      "A 0004-00018342",
      "A 0012-00093117",
      "A 0002-00045501",
      "A 0004-00018560",
    ]);
    store.filter.value = "late";
    expect(shownIn(store)).toEqual(["A 0004-00018342"]);
    store.filter.value = "paid";
    expect(shownIn(store)).toEqual(["A 0002-00044987", "A 0012-00092870"]);
  });

  it("CU-13 → CU-15: the ones received with the goods are listed to be paid", async () => {
    const [first] = (await api.getInvoicesData()).invoices as [SupplierInvoice];
    receivedInvoices.value = [
      { ...first, id: "received", deliveryNote: "R 0001-1", receivedDate: "2026-12-11" },
    ];
    const store = await loaded();
    expect(shownIn(store)[0]).toBe(first.number);
    expect(store.all.value[0]?.deliveryNote).toBe("R 0001-1");
  });

  it("RF-GE-08: the screen's data says how much of the month's AI cap is used", async () => {
    createInvoices({ ...(await api.getInvoicesData()), spend: "near" });
    expect(aiSpend.value).toBe("near");
  });

  it("CU-15: every piece of Facturas reads the same store", async () => {
    const store = await loaded();
    expect(runHook(useInvoices, (inner) => h(InvoicesContext.Provider, { value: store }, inner))).toBe(store);
  });
});

describe("saving an invoice", () => {
  it("RF-CO-04: shown at once in «Para pagar» and sent 5 s later with its reading", async () => {
    const store = await loaded();
    store.add(added);
    expect(store.all.value[0]).toMatchObject({
      number: "A 0002-00046000",
      paidDate: null,
      deliveryNote: null,
    });
    expect([store.filter.value, lastToast()?.text]).toEqual([
      "open",
      "Se guardó la factura de 3GE: queda para pagar",
    ]);
    await sent();
    expect(api.addInvoice).toHaveBeenCalledExactlyOnceWith(added, expect.any(String));
  });

  it("RF-CO-04: one already paid goes to «Pagadas»", async () => {
    const store = await loaded();
    store.add({ ...added, paidDate: "2026-12-10" });
    expect([store.filter.value, lastToast()?.text]).toEqual(["paid", "Se guardó la factura pagada de 3GE"]);
  });

  it("RNF-08: «Deshacer» takes it out and nothing is sent", async () => {
    const store = await loaded();
    store.add(added);
    lastToast()?.onUndo?.();
    await sent();
    expect(store.all.value.some(({ number }) => number === added.number)).toBe(false);
    expect(api.addInvoice).not.toHaveBeenCalled();
  });

  it.each(failures)("RF-GE-05: not sent (%s), it stays on screen and «Reintentar» sends it", async (kind) => {
    const store = await loaded();
    vi.mocked(api.addInvoice).mockRejectedValueOnce(httpFailure(kind));
    store.add(added);
    await sent();
    expect(store.all.value[0]?.number).toBe(added.number);
    expect(lastToast()?.text).toBe("No se pudo guardar la factura de 3GE");
    await lastToast()?.failure?.onRetry();
    expect(api.addInvoice).toHaveBeenCalledTimes(2);
  });
});
