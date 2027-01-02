// RNF-22 ADR-0067 §9: which columns of a sheet go to the AI as they are: the ones a recipe reads. Of any other, its title and how its cells look: it may
// say who sells it, who buys it or what somebody wrote.
import type { SheetCell } from "@backend/app/readBook";
import { cellText } from "../cellText";
import { isFilled } from "../recipe/cleanCell";
import { foldCell } from "../recipe/foldText";
import { isAmount, looksLikeTitles } from "../recipe/looksPriced";

type Row = SheetCell[];

// names: what the product is called, in the supplier's words; data: amounts, codes and a few usual words.
export type ColumnUse = "names" | "data" | "unused";

const names =
  /descrip|detalle|producto|articulo|nombre|denominacion|designacion|material|medida|presentacion|envase|formato|marca|linea|rubro|grupo|familia|categoria|modelo|color/;
const data =
  /cod|\bid\b|_id|\bart\b|sku|\bref|barra|\bean\b|precio|importe|costo|neto|lista|contado|gremio|publico|final|sugerido|valor|pvp|tarifa|\$|\biva\b|alicuota|unid|\bu\b|bulto|caja|cant|pack|paquete|oferta|promo|vigen|vence|hasta|desde|descuento|dto|bonif|moneda|cotiz|fecha/;

const nearlyAll = 0.8;

const isAmounts = (cells: SheetCell[]): boolean =>
  cells.length > 0 && cells.filter(isAmount).length >= cells.length * nearlyAll;

const useOf = (title: string, cells: SheetCell[]): ColumnUse => {
  if (names.test(title) && !/_id\b|^cod/.test(title)) return "names";
  return data.test(title) || isAmounts(cells) ? "data" : "unused";
};

// Without titles the longest texts are the names: nobody could read it without them.
const longestOf = (columns: SheetCell[][]): number => {
  const lengths = columns.map((cells) => cells.reduce<number>((sum, cell) => sum + cellText(cell).length, 0));
  return lengths.indexOf(Math.max(...lengths));
};

export const columnUses = (rows: Row[], products: Row[]): ColumnUse[] => {
  const titles = rows.find(looksLikeTitles) ?? [];
  const width = rows.reduce((most, row) => Math.max(most, row.length), 0);
  const columns = Array.from({ length: width }, (_, at) =>
    products.map((row) => row[at] ?? null).filter(isFilled),
  );
  const uses = columns.map((cells, at) => useOf(foldCell(titles[at]), cells));
  return uses.includes("names") ? uses : uses.with(longestOf(columns), "names");
};

const usual = new Set(
  "consultar consulte sin stock agotado discontinuado ver oferta ofertas promo precio precios lista neto final iva mas incluye incluido exento no si por cada desde hasta el la los las a de del con un una unidad unidades unid uni und un u c s x kg kgs kilo kilos g gr grs m mt mts metro metros cm mm l lt lts litro litros ml docena ciento cien millar mil par pares caja cajas bulto bultos pack packs blister rollo bolsa juego usd us ars pesos peso dolar dolares euro euros proximo ingreso".split(
    " ",
  ),
);

// The same number of letters, with its capitals: «Xxxxxxx Xxxxxxx».
export const shapeOf = (text: string): string => text.replace(/\p{Lu}/gu, "X").replace(/\p{Ll}/gu, "x");

// «consultar a Xxxxxxxx»: a cell of amounts says a few words, and nobody's name.
export const plainWords = (text: string): string =>
  text.replace(/\p{L}{2,}/gu, (word) => (usual.has(foldCell(word)) ? word : shapeOf(word)));

// A code has no spaces; what has them is something else.
export const dataText = (text: string): string => (/\s/.test(text.trim()) ? plainWords(text) : text);

const twoNames = /(?<![\p{L}«])\p{Lu}\p{Ll}+(?:\s+\p{Lu}\p{Ll}+)+/gu;
const capital = /(?<=[\p{L},;]\s)\p{Lu}\p{Ll}+/gu;

// What a person wrote: two names together, or one inside a sentence, that is no word of the sheet's titles.
export const withoutNames = (text: string, titles: string[]): string => {
  const known = new Set(titles.flatMap((title) => foldCell(title).split(/[^\p{L}]+/u)));
  const isKnown = (word: string): boolean => known.has(foldCell(word)) || usual.has(foldCell(word));
  const hidden = (found: string): string =>
    found.replace(/\p{L}+/gu, (word) => (isKnown(word) ? word : shapeOf(word)));
  // Between «» is what the sheet says.
  return text
    .split(/(«[^»]*»)/)
    .map((part, at) => (at % 2 ? part : part.replace(twoNames, hidden).replace(capital, hidden)))
    .join("");
};
