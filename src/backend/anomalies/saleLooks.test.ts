// How the anomalies of a sale and of the cash show (CU-03, RF-AN-03, RF-PR-10, RF-PR-13, RF-VE-09).
import { describe, expect, it } from "vitest";
import { ids, lookOf, storedLookOf, type LookCase } from "./anomaliesFixtures";

const sale = { alt: "Ver la venta", origin: "/sales", fix: "Marcar revisada" };
const DISC = "Disco de corte Norton 115 x 1 mm metal";
const disc = ids.cuttingDisc;

const cases: LookCase[] = [
  {
    id: "RF-PR-10",
    type: "manualPrice",
    subject: DISC,
    data: { productId: disc, manualPrice: 3000, suggested: 4200, deviation: -29 },
    look: {
      kind: "price",
      title: "Precio manual muy por debajo del sugerido",
      what: `${DISC} · $ 3.000`,
      detail: { type: "compare", expected: ["Sugerido", 4200], found: ["Cobrado", 3000] },
      ...sale,
    },
  },
  {
    id: "RF-PR-10",
    type: "manualPrice",
    subject: DISC,
    data: { productId: disc, manualPrice: 6000, suggested: 4200, deviation: 43 },
    look: { title: "Precio manual muy por encima del sugerido", what: `${DISC} · $ 6.000` },
  },
  {
    id: "RF-PR-13",
    type: "priceChangedAtCharge",
    subject: DISC,
    data: { productId: disc, chargedPrice: 4200, newPrice: 4410 },
    look: {
      kind: "price",
      title: "El precio cambió mientras se cobraba",
      what: DISC,
      detail: {
        type: "compare",
        expected: ["Se cobró", 4200],
        found: ["Precio nuevo", 4410],
        note: "Una lista cambió el precio mientras se cobraba: se cobró el que se mostró.",
      },
      ...sale,
    },
  },
  {
    id: "RF-AN-03",
    type: "belowCost",
    subject: DISC,
    data: { productId: disc, unitPrice: 1000, cost: 1718.87 },
    look: {
      kind: "price",
      title: "Venta por debajo del costo",
      detail: { type: "compare", expected: ["Costo", 1718.87], found: ["Cobrado", 1000] },
      ...sale,
    },
  },
  {
    id: "RF-PR-14",
    type: "supplierDiscount",
    subject: DISC,
    data: { productId: disc, discount: 62.5, usual: 10 },
    look: {
      kind: "price",
      title: "Descuento del proveedor lejos del habitual",
      what: DISC,
      detail: { type: "compare", expected: ["Habitual", "10 %"], found: ["En la venta", "62,5 %"] },
      ...sale,
    },
  },
  {
    id: "RF-VE-09",
    type: "cashDifference",
    subject: "Efectivo · faltan $ 2.000",
    data: { day: "2026-12-15", expectedCents: 18_400_000, countedCents: 18_200_000 },
    look: {
      kind: "cash",
      title: "Diferencia en el cierre de caja",
      detail: { type: "compare", expected: ["Esperado", 184_000], found: ["Contado", 182_000] },
      alt: "Ver la caja",
      origin: "/sales",
    },
  },
  {
    // CU-16 «Montos negativos»: the amounts go as numbers, so the screen draws a negative one with its minus sign
    // and in red, like every amount of the app.
    id: "RF-VE-09 RF-AN-01 CU-16",
    type: "cashDifference",
    subject: "Transferencia · sobran $ 14.501",
    data: { day: "2026-12-15", expectedCents: -500_000, countedCents: 950_125 },
    look: { detail: { type: "compare", expected: ["Esperado", -5000], found: ["Contado", 9501.25] } },
  },
];

// Data without the expected shape (another version of the use case) still shows its title.
const plain = [
  ["manualPrice", "Precio manual lejos del sugerido"],
  ["priceChangedAtCharge", "El precio cambió mientras se cobraba"],
  ["belowCost", "Venta por debajo del costo"],
  ["supplierDiscount", "Descuento del proveedor lejos del habitual"],
  ["cashDifference", "Diferencia en el cierre de caja"],
] as const;

describe("the anomalies of a sale", () => {
  it.each(cases)("$id: $type", async ({ type, subject, data, look }) => {
    expect(await lookOf(type, subject, data)).toMatchObject(look);
  });

  it.each(plain)("RF-AN-01: %s with other data shows its title", async (type, title) => {
    expect(await storedLookOf(type, "Algo", null)).toMatchObject({
      title,
      what: "Algo",
      detail: null,
      fix: "Marcar revisada",
    });
  });
});
