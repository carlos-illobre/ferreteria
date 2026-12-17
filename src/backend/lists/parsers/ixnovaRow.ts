// CU-05 RF-LP-05 RF-LP-11 RF-LP-13 RF-IN-09: one product row of IXNOVA's «Lista de precios» (brand, code,
// description, presentation price, unit price, VAT rate), or null when its prices or rate cannot be read.
import type { ParsedList } from "../parsedList";
import { ixnovaText } from "./ixnovaText";

type Cell = string | number | null | undefined;
type ParsedProduct = ParsedList["products"][number];

// The list writes quantity discounts in the description: «(Dcto. 10 x 6 Unds.)», «(DCTO X 12-24U)».
const quantityNotePattern = /\(\s*dcto[^)]*\)/i;
const vatPattern = /^(\d+(?:,\d+)?)\s*%$/;
// The unit price is the presentation price over the units, rounded to cents: half a cent in E4, with slack.
const halfCentE4 = 51;

const toE4 = (price: number): number => Math.round(price * 10_000);

// Several pack sizes fit the rounded unit price (5000 or 5001 for a box of screws): the roundest is the real one.
// null: sold one by one.
const packSize = (presentationE4: number, unitE4: number): number | null => {
  const fewest = Math.ceil(presentationE4 / (unitE4 + halfCentE4));
  const most = Math.floor(presentationE4 / (unitE4 - halfCentE4));
  const round = [100_000, 10_000, 1000, 100, 10].map((step) => Math.ceil(fewest / step) * step);
  const size = round.find((candidate) => candidate <= most) ?? fewest;
  return size === 1 ? null : size;
};

const vatRateE2 = (cell: Cell): number | null => {
  const rate = vatPattern.exec(ixnovaText(cell))?.[1];
  return rate === undefined ? null : Math.round(Number(rate.replace(",", ".")) * 100);
};

const splitDescription = (cell: Cell): { name: string; quantityNote: string | null } => {
  const description = ixnovaText(cell);
  const note = quantityNotePattern.exec(description);
  if (!note) return { name: description, quantityNote: null };
  return { name: ixnovaText(description.replace(note[0], " ")), quantityNote: note[0].slice(1, -1).trim() };
};

export const ixnovaRow = (row: Cell[], sheet: string): ParsedProduct | null => {
  const [brand, code, description, presentationPrice, unitPrice, vat] = row;
  const vatRate = vatRateE2(vat);
  if (typeof presentationPrice !== "number" || typeof unitPrice !== "number" || vatRate === null) return null;
  return {
    code: ixnovaText(code),
    ...splitDescription(description),
    brand: ixnovaText(brand) || null,
    presentation: null,
    barcodes: [],
    unitsPerPack: packSize(toE4(presentationPrice), toE4(unitPrice)),
    listPriceE4: toE4(unitPrice),
    supplierPriceE4: null,
    vatRateE2: vatRate,
    offerPriceE4: null,
    offerUntilDay: null,
    unit: null,
    sheet,
  };
};
