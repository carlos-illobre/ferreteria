// CU-05 RF-LP-03 RF-LP-05 RF-LP-06 RF-LP-11 RF-LP-16: IXNOVA's list. Seven institutional rows, the header, group
// rows («Grupo : 01- …») and products; prices net of VAT as its banner says; offers in their own sheet.
import type { ParsedList } from "../parsedList";
import type { SheetBook } from "@backend/app/readBook";
import type { ParserContract } from "../parserContract";
import { ixnovaOffers, type IxnovaOffer } from "./ixnovaOffers";
import { ixnovaRow } from "./ixnovaRow";
import { cellText } from "../cellText";

type Sheet = SheetBook[number];
type ParsedProduct = ParsedList["products"][number];

const titles = ["Marca", "Cod Articulo", "Descripción", "Precio IXNOVA", "Precio Unitario", "IVA"];
const header = titles.join("|");

const isHeader = (row: Sheet["rows"][number]): boolean => row.map(cellText).join("|") === header;

const hasHeader = (sheet: Sheet): boolean => sheet.rows.some(isHeader);

// The offer is for the presentation; the list price, for the unit.
const withOffer = (product: ParsedProduct, offer: IxnovaOffer | undefined): ParsedProduct => {
  if (!offer) return product;
  if ("note" in offer)
    return { ...product, quantityNote: [product.quantityNote, offer.note].filter(Boolean).join(" · ") };
  return {
    ...product,
    offerPriceE4: Math.round((offer.offerPrice * 10_000) / (product.unitsPerPack ?? 1)),
    offerUntilDay: offer.offerUntilDay,
  };
};

// Rows with a code are products; the rest (groups, blanks) only organize the list.
const readSheet = (sheet: Sheet): (ParsedProduct | null)[] =>
  sheet.rows
    .slice(sheet.rows.findIndex(isHeader) + 1)
    .filter((row) => cellText(row[1]))
    .map((row) => ixnovaRow(row, sheet.name));

const isWithVat = (book: SheetBook): boolean | null =>
  book.some(({ rows }) => rows.some((row) => /SIN IVA/i.test(cellText(row[0])))) ? false : null;

export const ixnova: ParserContract = {
  id: "ixnova",
  codeTitle: "Cod Articulo",
  titles,
  // The changes since the list before, and the offers it reads apart.
  otherTabs: ["Cambios de precios", "Ofertas vigentes"],
  recognize: (book) => book.some(hasHeader),
  parse: (book) => {
    const offers = ixnovaOffers(book);
    const read = book.filter(hasHeader).flatMap(readSheet);
    const products = read.flatMap((product) =>
      product ? [withOffer(product, offers.get(product.code))] : [],
    );
    return {
      supplier: "IXNOVA",
      isWithVat: isWithVat(book),
      products,
      unreadRows: read.length - products.length,
    };
  },
};
