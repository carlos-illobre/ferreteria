// ADR-0067 §6: the old readers (parsers/) no longer import: they are the control. A sheet one of them knows is read by both, and
// compared product by product: while they differ, nothing is imported until a person decides (takeSheet). Without them, this
// file, its column and its line in Planillas go too.
import type { SheetBook } from "@backend/app/readBook";
import type { ControlDifference, SheetControl } from "@shared/lists/types";
import type { ParsedList } from "./parsedList";
import type { ParserContract } from "./parserContract";
import { parsers } from "./parsers";

type Product = ParsedList["products"][number];

const mostShown = 50;

const pesos = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const money = (valueE4: number): string => `$ ${pesos.format(valueE4 / 10_000)}`;
const moneyOrNull = (valueE4: number | null): string | null => (valueE4 === null ? null : money(valueE4));

// Each datum as a person reads it; what is not there, by its name.
type Datum = [what: string, none: string, read: (product: Product) => string | null];
const data: Datum[] = [
  ["Nombre", "Sin nombre", ({ name }) => name],
  ["Marca", "Sin marca", ({ brand }) => brand],
  ["Presentación", "Sin presentación", ({ presentation }) => presentation],
  ["Código de barras", "Sin código", ({ barcodes }) => barcodes.join(", ") || null],
  [
    "Unidades por bulto",
    "No lo dice",
    ({ unitsPerPack }) => (unitsPerPack === null ? null : String(unitsPerPack)),
  ],
  ["Precio", "Sin precio", ({ listPriceE4 }) => money(listPriceE4)],
  ["Precio sugerido", "Sin sugerido", ({ supplierPriceE4 }) => moneyOrNull(supplierPriceE4)],
  ["IVA", "No lo dice", ({ vatRateE2 }) => (vatRateE2 === null ? null : `${vatRateE2 / 100} %`)],
  ["Descuento por cantidad", "Sin descuento", ({ quantityNote }) => quantityNote],
  ["Oferta", "Sin oferta", ({ offerPriceE4 }) => moneyOrNull(offerPriceE4)],
  ["Vencimiento de la oferta", "Sin fecha", ({ offerUntilDay }) => offerUntilDay],
  ["Unidad", "Por unidad", ({ unit }) => unit],
  ["Hoja", "Sin hoja", ({ sheet }) => sheet],
];

// As the import does: of a repeated code, the first.
const byCode = ({ products }: ParsedList): Map<string, Product> => {
  const first = new Map<string, Product>();
  for (const product of products) if (!first.has(product.code)) first.set(product.code, product);
  return first;
};

const differencesOf = (mine: Product, theirs: Product): ControlDifference[] =>
  data.flatMap(([what, none, read]) => {
    const [recipe, reader] = [read(mine) ?? none, read(theirs) ?? none];
    return recipe === reader ? [] : [{ product: mine.name, what, recipe, reader }];
  });

const productDifferences = (list: ParsedList, control: ParsedList): ControlDifference[] => {
  const [mine, theirs] = [byCode(list), byCode(control)];
  const extra = [...mine].flatMap(([code, product]) => {
    const other = theirs.get(code);
    if (other) return differencesOf(product, other);
    return [
      {
        product: product.name,
        what: "Producto",
        recipe: money(product.listPriceE4),
        reader: "No está",
      },
    ];
  });
  const missing = [...theirs].flatMap(([code, { name, listPriceE4 }]) =>
    mine.has(code)
      ? []
      : [{ product: name, what: "Producto", recipe: "No está", reader: money(listPriceE4) }],
  );
  return [...extra, ...missing];
};

// What the whole list says: whether its prices include VAT, and the rows nobody could read.
const listDifferences = (list: ParsedList, control: ParsedList): ControlDifference[] => {
  const vat = ({ isWithVat }: ParsedList): string =>
    isWithVat === null ? "No lo dice" : isWithVat ? "Con IVA" : "Sin IVA";
  const unread = ({ unreadRows }: ParsedList): string => String(unreadRows);
  return [
    { what: "IVA", read: vat },
    { what: "Filas sin leer", read: unread },
  ].flatMap(({ what, read }) =>
    read(list) === read(control)
      ? []
      : [{ product: "Toda la lista", what, recipe: read(list), reader: read(control) }],
  );
};

const compared = (list: ParsedList, control: ParsedList): SheetControl => {
  const differences = [...listDifferences(list, control), ...productDifferences(list, control)];
  return {
    productCount: byCode(list).size,
    differenceCount: differences.length,
    differences: differences.slice(0, mostShown),
  };
};

const parserList = (parser: ParserContract, book: SheetBook, fileName: string): ParsedList => {
  const list = parser.parse(book, fileName);
  const lost = book.reduce((sum, { lostRows = 0 }) => sum + lostRows, 0);
  return { ...list, unreadRows: list.unreadRows + lost };
};

// null: no reader knows it, or the one that does fails: a control never stops an import.
export const controlReading = (list: ParsedList, book: SheetBook, fileName: string): SheetControl | null => {
  try {
    const parser = parsers.find((one) => one.recognize(book, fileName));
    return parser ? compared(list, parserList(parser, book, fileName)) : null;
  } catch {
    return null;
  }
};
