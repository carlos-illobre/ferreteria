// The store of Pedidos (CU-12; ADR-0046 «Stores del frontend»): what is on its way or late, the filters, and starting,
// opening and cancelling an order.
import { h } from "preact";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { httpFailure } from "@lib/http/httpFailure";
import * as api from "./api";
import { OrdersContext } from "./OrdersContext";
import { loadedOrders, muteSaves, navigate, orderOf, settled } from "./ordersTestStore";
import { suggestedOnOpen } from "./suggestedOnOpen";
import { useOrders } from "./useOrders";

vi.mock("./mocks/api", { spy: true });

beforeAll(muteSaves);
afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("what Pedidos shows (CU-12 P-08)", () => {
  it("RF-CO-06: how many are late, on their way and drafts, and what is still to receive", async () => {
    const store = await loadedOrders();
    expect(store.summary.value).toEqual({
      late: 1,
      onTheWay: 2,
      drafts: 1,
      toReceive: 214300 + 301452 + 296648,
    });
    expect(runHook(useOrders, (inner) => h(OrdersContext.Provider, { value: store }, inner))).toBe(store);
  });

  it.each([
    ["open", ["P-0041", "P-0042", "P-0043", "P-0044"]],
    ["late", ["P-0041"]],
    ["received", ["P-0039", "P-0038"]],
    ["cancelled", ["P-0040"]],
  ] as const)("RF-CO-06: the filter «%s»", async (filter, ids) => {
    const store = await loadedOrders();
    store.pickFilter(filter);
    expect(store.shown.value.map(({ order }) => order.id)).toEqual(ids);
  });
});

describe("acting on an order (CU-12)", () => {
  it("RF-CO-06: cancelled from the list; «Deshacer» puts it back", async () => {
    const store = await loadedOrders();
    store.cancel(orderOf(store, "P-0043"));
    expect(orderOf(store, "P-0043")).toMatchObject({ status: "cancelled", cancelledOn: "2026-12-11" });
    expect(lastToast()?.text).toBe("Se canceló el pedido P-0043");
    lastToast()?.onUndo?.();
    expect(orderOf(store, "P-0043").status).toBe("sent");
    await settled();
    expect(vi.mocked(api.saveStatus).mock.calls.map(([sent]) => sent)).toEqual([
      { orderId: "P-0043", from: "sent", to: "cancelled" },
      { orderId: "P-0043", from: "cancelled", to: "sent" },
    ]);
  });

  it("CU-12: an order opens on its screen", async () => {
    const store = await loadedOrders();
    store.open(orderOf(store, "P-0041"));
    expect(navigate).toHaveBeenCalledWith("/order/P-0041");
  });

  it("CU-12: a new order to a supplier with a draft opens that one; «Armar» asks for its suggested products", async () => {
    const store = await loadedOrders();
    store.openFor("ERPA", true);
    await settled();
    expect(api.saveNewOrder).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith("/order/P-0044");
    expect(suggestedOnOpen.take("P-0044")).toBe(true);
    expect(suggestedOnOpen.take("P-0044")).toBe(false);
  });

  it("CU-12: without a draft, the server starts one", async () => {
    const store = await loadedOrders();
    vi.mocked(api.saveNewOrder).mockResolvedValueOnce({
      ...orderOf(store, "P-0044"),
      id: "P-0045",
      supplier: "3GE",
    });
    store.openFor("3GE", false);
    await settled();
    expect(api.saveNewOrder).toHaveBeenCalledWith("3GE", expect.any(String));
    expect(navigate).toHaveBeenCalledWith("/order/P-0045");
    expect(suggestedOnOpen.take("P-0045")).toBe(false);
  });

  it("S5 UI-6 RF-GE-02: an order that could not be started says so, and «Reintentar» starts it and opens it", async () => {
    const store = await loadedOrders();
    vi.mocked(api.saveNewOrder)
      .mockRejectedValueOnce(httpFailure("offline"))
      .mockResolvedValueOnce({ ...orderOf(store, "P-0044"), id: "P-0045", supplier: "3GE" });
    store.openFor("3GE", false);
    await settled();
    expect([lastToast()?.text, navigate.mock.calls.length]).toEqual(["No se pudo guardar el pedido", 0]);
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect(navigate).toHaveBeenCalledWith("/order/P-0045");
  });
});
