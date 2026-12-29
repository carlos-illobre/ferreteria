// CU-09, CU-10: how the anomalies of a sale and of the cash show (RF-PR-10, RF-PR-13, RF-PR-14, RF-AN-03, RF-VE-09). They are only marked reviewed; the other button opens Ventas del día.
import { saleAnomalyKinds as kinds } from "@shared/anomalies/kinds/saleAnomalyKinds";
import type { AnomalyType } from "@shared/anomalies/types";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { compare, parsed, reviewOnly, type Look } from "./anomalyLook";

const sale = { alt: "Ver la venta", origin: "/sales" } as const;

const manualPrice: Look = ({ subject, data }) => {
  const facts = parsed(kinds.manualPrice.data, data);
  if (!facts)
    return reviewOnly({ kind: "price", title: "Precio manual lejos del sugerido", what: subject, ...sale });
  const side = facts.deviation > 0 ? "encima" : "debajo";
  return reviewOnly(
    {
      kind: "price",
      title: `Precio manual muy por ${side} del sugerido`,
      what: `${subject} · ${formatMoney(facts.manualPrice)}`,
      ...sale,
    },
    compare(["Sugerido", facts.suggested], ["Cobrado", facts.manualPrice]),
  );
};

// RF-PR-13: charged at the price shown; the list changed it in the seconds the charge waited.
const priceChangedAtCharge: Look = ({ subject, data }) => {
  const facts = parsed(kinds.priceChangedAtCharge.data, data);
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
      ["Se cobró", facts.chargedPrice],
      ["Precio nuevo", facts.newPrice],
      "Una lista cambió el precio mientras se cobraba: se cobró el que se mostró.",
    ),
  );
};

const supplierDiscount: Look = ({ subject, data }) => {
  const facts = parsed(kinds.supplierDiscount.data, data);
  const title = "Descuento del proveedor lejos del habitual";
  return reviewOnly(
    { kind: "price", title, what: subject, ...sale },
    facts &&
      compare(["Habitual", formatPercent(facts.usual)], ["En la venta", formatPercent(facts.discount)]),
  );
};

const belowCost: Look = ({ subject, data }) => {
  const facts = parsed(kinds.belowCost.data, data);
  const look = { kind: "price", title: "Venta por debajo del costo", what: subject, ...sale } as const;
  return reviewOnly(look, facts && compare(["Costo", facts.cost], ["Cobrado", facts.unitPrice]));
};

const cashDifference: Look = ({ subject, data }) => {
  const facts = parsed(kinds.cashDifference.data, data);
  const look = {
    kind: "cash",
    title: "Diferencia en el cierre de caja",
    what: subject,
    alt: "Ver la caja",
    origin: "/sales",
  } as const;
  return reviewOnly(
    look,
    facts && compare(["Esperado", facts.expectedCents / 100], ["Contado", facts.countedCents / 100]),
  );
};

export const saleLooks = {
  manualPrice,
  priceChangedAtCharge,
  belowCost,
  supplierDiscount,
  cashDifference,
} satisfies Partial<Record<AnomalyType, Look>>;
