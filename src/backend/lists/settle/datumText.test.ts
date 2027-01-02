// RF-LP-21: each datum of a product in the words of a question's options; what is not there, by its name.
import { expect, it } from "vitest";
import type { ProductDatum } from "../parsedList";
import { datumText } from "./datumText";

const full = {
  ...{
    code: "A1",
    name: "Pinza",
    brand: "Acme",
    presentation: "x 2",
    barcodes: ["7790001", "7790002"],
    unitsPerPack: 12,
  },
  ...{
    listPriceE4: 12_345_600,
    supplierPriceE4: 20_000,
    vatRateE2: 1050,
    quantityNote: "x 10",
    unit: "m" as const,
  },
  ...{ offerPriceE4: 10_000, offerUntilDay: null, sheet: "Lista" },
};
const empty = {
  ...{ ...full, brand: null, presentation: null, barcodes: [], unitsPerPack: null, supplierPriceE4: null },
  ...{ vatRateE2: null, quantityNote: null, unit: null, offerPriceE4: null },
};

it.each([
  ["code", "A1", "A1"],
  ["name", "Pinza", "Pinza"],
  ["brand", "Acme", "Sin marca"],
  ["presentation", "x 2", "Sin presentación"],
  ["barcodes", "7790001, 7790002", "Sin código de barras"],
  ["pack", "12 unidades", "No dice cuántas trae"],
  ["price", "$ 1.234,56", "$ 1.234,56"],
  ["suggested", "$ 2,00", "Sin sugerido"],
  ["vat", "10,5 %", "No lo dice"],
  ["note", "x 10", "Sin descuento"],
  ["offer", "$ 1,00, sin fecha", "Sin oferta"],
  ["unit", "Por m", "Por unidad"],
] as [ProductDatum, string, string][])("RF-LP-21: its %s: «%s», or «%s»", (datum, said, none) => {
  expect([datumText(datum, full), datumText(datum, empty)]).toEqual([said, none]);
});
