// CU-09, CU-10: how the anomalies of a sale and of the cash show (RF-PR-10, RF-PR-13, RF-AN-03, RF-VE-05,
// RF-VE-08, RF-VE-09). They are only marked reviewed; the other button opens Ventas del día.
import * as v from "valibot";
import type { AnomalyType } from "@shared/anomalies/types";
import { pesos } from "./anomalyFigures";
import { compare, parsed, reviewOnly, type Look } from "./anomalyLook";

const sale = { alt: "Ver la venta", origin: "/sales" } as const;

const manualSchema = v.object({ manualPrice: v.number(), suggested: v.number(), deviation: v.number() });
const chargedSchema = v.object({ chargedPrice: v.number(), newPrice: v.number() });
const belowSchema = v.object({ unitPrice: v.number(), cost: v.number() });
const voidedSchema = v.object({ reason: v.string() });
const cashSchema = v.object({ expectedCents: v.number(), countedCents: v.number() });

const manualPrice: Look = ({ subject, data }) => {
  const facts = parsed(manualSchema, data);
  if (!facts)
    return reviewOnly({ kind: "price", title: "Precio manual lejos del sugerido", what: subject, ...sale });
  const side = facts.deviation > 0 ? "encima" : "debajo";
  return reviewOnly(
    {
      kind: "price",
      title: `Precio manual muy por ${side} del sugerido`,
      what: `${subject} · ${pesos(facts.manualPrice)}`,
      ...sale,
    },
    compare(["Sugerido", pesos(facts.suggested)], ["Cobrado", pesos(facts.manualPrice)]),
  );
};

// RF-PR-13: charged at the price shown; the list changed it in the seconds the charge waited.
const priceChangedAtCharge: Look = ({ subject, data }) => {
  const facts = parsed(chargedSchema, data);
  const look = {
    kind: "price",
    title: "El precio cambió mientras se cobraba",
    what: subject,
    ...sale,
  } as const;
  if (!facts) return reviewOnly(look);
  return reviewOnly(
    look,
    compare(
      ["Se cobró", pesos(facts.chargedPrice)],
      ["Precio nuevo", pesos(facts.newPrice)],
      "Una lista cambió el precio mientras se cobraba: se cobró el que se mostró.",
    ),
  );
};

const belowCost: Look = ({ subject, data }) => {
  const facts = parsed(belowSchema, data);
  const look = { kind: "price", title: "Venta por debajo del costo", what: subject, ...sale } as const;
  return reviewOnly(
    look,
    facts && compare(["Costo", pesos(facts.cost)], ["Cobrado", pesos(facts.unitPrice)]),
  );
};

const saleVoided: Look = ({ subject, data }) => {
  const reason = parsed(voidedSchema, data)?.reason;
  const what = reason ? `${subject} · ${reason}` : subject;
  return reviewOnly({ kind: "cash", title: "Venta anulada o devuelta", what, ...sale });
};

const paperSale: Look = ({ subject }) =>
  reviewOnly({ kind: "cash", title: "Venta cargada desde el papel", what: subject, ...sale });

const cashDifference: Look = ({ subject, data }) => {
  const facts = parsed(cashSchema, data);
  const look = {
    kind: "cash",
    title: "Diferencia en el cierre de caja",
    what: subject,
    alt: "Ver la caja",
    origin: "/sales",
  } as const;
  return reviewOnly(
    look,
    facts &&
      compare(["Esperado", pesos(facts.expectedCents / 100)], ["Contado", pesos(facts.countedCents / 100)]),
  );
};

export const saleLooks = {
  manualPrice,
  priceChangedAtCharge,
  belowCost,
  saleVoided,
  paperSale,
  cashDifference,
} satisfies Partial<Record<AnomalyType, Look>>;
