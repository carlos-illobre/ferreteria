// How the anomalies of an order and of what arrived show (CU-03, CU-12, CU-13, RF-CO-06, RF-CO-07, RF-CO-09).
import { describe, expect, it } from "vitest";
import { seededApp } from "@backend/app/seededApp";
import { addAnomaly, ids, lookOf, storedLookOf, type LookCase } from "./anomaliesFixtures";
import { shownAnomalies } from "@backend/app/shownAnomalies";

const receive = {
  kind: "order",
  alt: "Ver la recepción",
  origin: "/receive",
  fix: "Marcar revisada",
} as const;
const invoice = {
  productId: ids.superglue,
  supplier: "ERPA",
  orderCode: "P-0042",
  invoiceNumber: "A 0004-00018560",
};

const cases: LookCase[] = [
  {
    id: "RF-CO-06",
    type: "lateOrder",
    subject: "P-0045",
    data: { supplier: "ERPA", expectedOn: "2026-12-10" },
    look: {
      kind: "order",
      title: "Pedido atrasado",
      what: "P-0045 · ERPA · se esperaba el 10/12",
      alt: "Ver el pedido",
      origin: "/orders",
    },
  },
  {
    id: "RF-CO-07",
    type: "receivingDifference",
    subject: "Remito 0001-00012345",
    data: { orderCode: "P-0045", productId: ids.superglue, ordered: 6, received: 5 },
    look: { title: "Llegó distinto de lo pedido", ...receive },
  },
  {
    id: "RF-AN-03",
    type: "readingCorrected",
    subject: "Remito 0001-00012345",
    data: { receivingId: "receiving-1" },
    look: { title: "Se corrigió lo leído de una foto", ...receive },
  },
  {
    id: "RF-CO-09",
    type: "invoicePrice",
    subject: "Adhesivo Suprabond transparente 100 ml",
    data: { ...invoice, orderPrice: 6660, invoicePrice: 7128 },
    look: {
      kind: "price",
      title: "La factura de ERPA trae otro precio",
      detail: {
        type: "compare",
        expected: ["En el pedido P-0042", "$ 6.660"],
        found: ["En la factura A 0004-00018560", "$ 7.128"],
        note: "Sube 7 % sobre lo pedido. Puede ser un aumento que todavía no llegó en la lista, o un error de la factura.",
      },
      fix: "Usar el precio de la factura",
      alt: "Dejar el del pedido",
      origin: "/receive",
    },
  },
  {
    id: "RF-CO-09",
    type: "invoicePrice",
    subject: "Adhesivo",
    data: { ...invoice, orderPrice: 100, invoicePrice: 90 },
    look: { detail: expect.objectContaining({ note: expect.stringMatching(/^Baja 10 % sobre lo pedido/) }) },
  },
];

describe("the anomalies of an order", () => {
  it.each(cases)("$id: $type", async ({ type, subject, data, look }) => {
    expect(await lookOf(type, subject, data)).toMatchObject(look);
  });

  it.each([
    ["lateOrder", "Pedido atrasado"],
    ["invoicePrice", "La factura trae otro precio"],
  ] as const)("RF-AN-01: %s with other data shows its title", async (type, title) => {
    expect(await storedLookOf(type, "Algo", null)).toMatchObject({ title, what: "Algo", detail: null });
  });

  it("RF-CO-06: a late order opens its order", async () => {
    const app = await seededApp();
    const data = { supplier: "ERPA", expectedOn: "2026-12-10" };
    await addAnomaly(app, { type: "lateOrder", subject: "P-0045", data, originId: "order-1" });
    expect((await shownAnomalies(app))[0]?.origin).toBe("/order/order-1");
  });
});
