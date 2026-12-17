// How Pedidos says when and how each order is (CU-12, RF-CO-01, RF-CO-06, RF-IN-07).
import { describe, expect, it } from "vitest";
import type { Order, SuggestedProduct } from "@shared/orders/types";
import { arrivalQuick } from "./arrivalQuick";
import { madeOn, whenText } from "./orderDates";
import { isAwaited, lateLook, statusLook } from "./orderLook";
import { arrivalText, madeText } from "./orderStatusText";
import { missingText, namedOf } from "./suggestionText";

const today = "2026-12-11";
const order = (change: Partial<Order>): Order =>
  ({
    id: "P-0050",
    status: "sent",
    lines: [],
    createdOn: "2026-12-05",
    sentOn: null,
    expectedOn: "2026-12-14",
    receivedOn: null,
    cancelledOn: null,
    missing: null,
    ...change,
  }) as Order;

describe("when an order is (RF-CO-01, RF-CO-06)", () => {
  it.each([
    [{ status: "draft" }, false, "Sin enviar"],
    [{}, false, "Llega el 14/12"],
    [{}, true, "Llegaba el 14/12"],
    [{ expectedOn: null }, true, "Llegaba el "],
    [{ status: "partial", missing: { text: "", short: "Falta 1 de 6" } }, false, "Falta 1 de 6"],
    [{ status: "partial" }, false, "Llegó una parte"],
    [{ status: "received", receivedOn: today }, false, "Recibido hoy"],
    [{ status: "received" }, false, "Recibido hoy"],
    [{ status: "cancelled", cancelledOn: "2026-12-02" }, false, "Cancelado el 02/12"],
    [{ status: "cancelled" }, false, "Cancelado hoy"],
  ] as const)("RF-CO-06: %j, late %s: «%s»", (change, isLate, text) => {
    expect(whenText(order(change), today, isLate)).toBe(text);
  });

  it("CU-12: made the day it was sent, or started while a draft", () => {
    expect([madeOn(order({ sentOn: "2026-12-06" })), madeOn(order({}))]).toEqual([
      "2026-12-06",
      "2026-12-05",
    ]);
  });

  it.each([
    [{ status: "draft", createdOn: today }, "Pedido nuevo · empezado hoy"],
    [{ status: "draft", createdOn: today, lines: [{}] }, "P-0050 · empezado hoy"],
    [{ status: "draft" }, "P-0050 · empezado el 05/12"],
    [{ sentOn: "2026-12-08" }, "P-0050 · enviado el 08/12"],
  ] as const)("CU-12: under the supplier, %j: «%s»", (change, text) => {
    expect(madeText(order(change as Partial<Order>), today)).toBe(text);
  });

  it.each([
    [{ status: "received", receivedOn: "2026-12-10" }, "Llegó el 10/12"],
    [{ status: "received" }, "Esperado el 14/12"],
    [{}, "Esperado el 14/12"],
    [{ expectedOn: null }, "Sin fecha"],
  ] as const)("RF-CO-01: once sent, %j: «%s»", (change, text) => {
    expect(arrivalText(order(change))).toBe(text);
  });

  it("RF-CO-01: the usual days for the goods to arrive, none before tomorrow", () => {
    expect(arrivalQuick(today)).toEqual([
      { label: "Mañana", date: "2026-12-12" },
      { label: "En 3 días", date: "2026-12-14" },
    ]);
  });
});

describe("how each state looks (RF-CO-06)", () => {
  it("RF-CO-06: each state with its label; sent or partly received are awaited", () => {
    expect(
      ["draft", "sent", "partial", "received", "cancelled"].map((each) => statusLook(each as never).label),
    ).toEqual(["Borrador", "Enviado", "Recibido parcial", "Recibido", "Cancelado"]);
    expect(lateLook.label).toBe("Atrasado");
    expect(["sent", "partial", "draft"].map((each) => isAwaited(each as never))).toEqual([true, true, false]);
  });
});

describe("the suggested products (RF-IN-07)", () => {
  const product = (name: string, isOut: boolean, unit: string | null = null): SuggestedProduct =>
    ({ name, isOut, missing: 4, unit }) as SuggestedProduct;

  it("RF-IN-07: the ones out of stock are named first; without any, the first ones", () => {
    const products = [product("a", false), product("b", true), product("c", true)];
    expect(namedOf({ supplier: "ERPA", products }, 1).map(({ name }) => name)).toEqual(["b"]);
    expect(namedOf({ supplier: "ERPA", products: [products[0] as SuggestedProduct] }, 2)).toHaveLength(1);
  });

  it("RF-IN-07: how many are missing, in their unit", () => {
    expect([missingText(product("a", false)), missingText(product("b", false, "m"))]).toEqual([
      "faltan 4",
      "faltan 4 m",
    ]);
  });
});
