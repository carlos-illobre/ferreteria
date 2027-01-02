// RF-LP-21: each datum of a product as a person reads it; what is not there, by its name.
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { ProductDatum } from "../parsedList";
import type { Product } from "./causeTypes";

const pesos = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
export const moneyText = (e4: number): string => `$ ${pesos.format(e4 / 10_000)}`;

const offerText = ({ offerPriceE4, offerUntilDay }: Product): string => {
  if (offerPriceE4 === null) return "Sin oferta";
  const until = offerUntilDay === null ? "sin fecha" : `hasta el ${dayMonth(offerUntilDay)}`;
  return `${moneyText(offerPriceE4)}, ${until}`;
};

const texts: Record<ProductDatum, (product: Product) => string> = {
  code: ({ code }) => code,
  name: ({ name }) => name,
  brand: ({ brand }) => brand ?? "Sin marca",
  presentation: ({ presentation }) => presentation ?? "Sin presentación",
  barcodes: ({ barcodes }) => barcodes.join(", ") || "Sin código de barras",
  pack: ({ unitsPerPack }) => (unitsPerPack === null ? "No dice cuántas trae" : `${unitsPerPack} unidades`),
  price: ({ listPriceE4 }) => moneyText(listPriceE4),
  suggested: ({ supplierPriceE4 }) =>
    supplierPriceE4 === null ? "Sin sugerido" : moneyText(supplierPriceE4),
  vat: ({ vatRateE2 }) =>
    vatRateE2 === null ? "No lo dice" : `${String(vatRateE2 / 100).replace(".", ",")} %`,
  note: ({ quantityNote }) => quantityNote ?? "Sin descuento",
  offer: offerText,
  unit: ({ unit }) => (unit === null ? "Por unidad" : `Por ${unit}`),
};

export const datumText = (datum: ProductDatum, product: Product): string => texts[datum](product);
