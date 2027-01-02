// CU-05 RF-LP-16: IXNOVA's «Ofertas vigentes» sheet, by product code: the offer price of the presentation
// («1 u. o más: $ 1.049,92 c/u») and its last day («1/9/2026»). One that asks for more («24 a 9999999 u.: …») is not the price of
// one: it is a quantity discount, said as written (RF-LP-13).
import type { SheetBook } from "@backend/app/readBook";
import { cellText } from "../cellText";

export type IxnovaOffer = { offerPrice: number; offerUntilDay: string } | { note: string };

const offerPricePattern = /\$\s*([\d.]+,\d+)/;

const fromOnePattern = /^1\s*u/i;
// «To 9999999» is no limit.
const noLimitPattern = / a 9{5,} u\./;

const isoDay = (day: string): string =>
  day
    .split("/")
    .map((part) => part.padStart(2, "0"))
    .reverse()
    .join("-");

const toOffer = (row: (string | number | null)[]): [string, IxnovaOffer][] => {
  const text = cellText(row[4]);
  const price = offerPricePattern.exec(text)?.[1];
  if (price === undefined) return [];
  if (!fromOnePattern.test(text)) {
    const note = `${text.replace(noLimitPattern, " u. o más")}, hasta el ${cellText(row[5])}`;
    return [[cellText(row[1]), { note }]];
  }
  const offerPrice = Number(price.replaceAll(".", "").replace(",", "."));
  return [[cellText(row[1]), { offerPrice, offerUntilDay: isoDay(cellText(row[5])) }]];
};

export const ixnovaOffers = (book: SheetBook): Map<string, IxnovaOffer> => {
  const rows = book.find((sheet) => sheet.name === "Ofertas vigentes")?.rows ?? [];
  const header = rows.findIndex((row) => row[1] === "Cod Articulo");
  return new Map(rows.slice(header + 1).flatMap(toOffer));
};
