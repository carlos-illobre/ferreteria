// CU-05 RF-LP-16: IXNOVA's «Ofertas vigentes» sheet, by product code: the offer price of the presentation
// («1 u. o más: $ 1.002,99 c/u») and its last day («1/9/2026»).
import type { SheetBook } from "../parserContract";
import { ixnovaText } from "./ixnovaText";

export type IxnovaOffer = { offerPrice: number; offerUntilDay: string };

const offerPricePattern = /\$\s*([\d.]+,\d+)/;

const isoDay = (day: string): string =>
  day
    .split("/")
    .map((part) => part.padStart(2, "0"))
    .reverse()
    .join("-");

const toOffer = (row: (string | number | null)[]): [string, IxnovaOffer][] => {
  const price = offerPricePattern.exec(ixnovaText(row[4]))?.[1];
  if (price === undefined) return [];
  const offerPrice = Number(price.replaceAll(".", "").replace(",", "."));
  return [[ixnovaText(row[1]), { offerPrice, offerUntilDay: isoDay(ixnovaText(row[5])) }]];
};

export const ixnovaOffers = (book: SheetBook): Map<string, IxnovaOffer> => {
  const rows = book.find((sheet) => sheet.name === "Ofertas vigentes")?.rows ?? [];
  const header = rows.findIndex((row) => row[1] === "Cod Articulo");
  return new Map(rows.slice(header + 1).flatMap(toOffer));
};
