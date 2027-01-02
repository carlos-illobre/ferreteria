// RF-LP-02 RF-LP-21 ADR-0067 §8: what decides the money of a new format is always asked, though both recipes agree: which cell is the
// price, over the products most likely to show a mistake; whether it is of the unit or of the pack; and whether it includes VAT. What a
// person says that the recipes do not is asked once more, with another product; said again, the recipe is the one that is wrong.
import type { AmountPlace, ProductPlace } from "../parsedList";
import { foldCell } from "../recipe/foldText";
import type { Cause, CauseKind, Choice, Product, Ruling } from "./causeTypes";
import { columnsFor } from "./amountColumns";
import { amountAt } from "./cellChoice";
import { isByPack, misleading } from "./misleading";
import { caseOf, groupBy, type Settling } from "./settling";

export interface NewFormat {
  // What a person said twice against the recipes, for whoever writes them again.
  facts: string[];
  isWithVat: boolean | null;
}

const pricesAsked = 3;

const said = ({ rulings }: Settling, kind: CauseKind): Ruling[] => rulings.filter((one) => one.kind === kind);

const ask = (settling: Settling, kind: CauseKind, [products, isAgain]: [Product[], boolean]): void => {
  const cases = products.map((product) => caseOf(settling, product));
  const cause: Cause = { key: kind, kind, datum: null, reason: "", titles: [], cases };
  settling.causes.push(isAgain ? { ...cause, isAgain } : cause);
};

const isOfPlace = ({ sheet, place: own }: Product, { place }: Ruling): boolean =>
  sheet === place?.tab && own?.row === place.row;

// The ones asked about have a price.
type PricedPlace = ProductPlace & { price: AmountPlace };

const isPriceCell = (settling: Settling, ruling: Ruling): boolean => {
  const { choice } = ruling;
  if (choice.kind !== "cell") return false;
  const asked = [...settling.products.values()].filter((one) => isOfPlace(one, ruling));
  const cells = asked.flatMap(({ place }) => (place as PricedPlace).price.cells);
  // Two columns with the same amount in that row: either one is right.
  const amount = (column: number): number | null =>
    amountAt(settling, { ...(ruling.place as { tab: string; row: number }), column });
  return cells.some(({ column }) => column === choice.column || amount(column) === amount(choice.column));
};

const priceFact = ({ choice }: Ruling): string =>
  choice.kind === "cell"
    ? `El precio que pagamos está en la columna «${choice.title ?? choice.column + 1}».`
    : "El precio que pagamos no está en la columna elegida.";

// Twice the same, it is that; two different ones, nobody knows which, and neither of them is what the recipes read.
const saidTwice = (wrong: Ruling[]): string[] => {
  const facts = groupBy(wrong, priceFact);
  const [twice] = [...facts].find(([, rulings]) => rulings.length > 1) ?? [];
  if (twice !== undefined) return [twice];
  return facts.size > 1 ? ["Las respuestas sobre qué columna tiene el precio que pagamos no coinciden."] : [];
};

const isLastOf = (wrong: Ruling[], answers: Ruling[]): boolean =>
  wrong.length > 0 && wrong.at(-1) === answers.at(-1);

// Another column has the same amount as its price: whichever is tapped says nothing.
const hasTwins = (settling: Settling, product: Product): boolean => {
  const { sheet: tab, place } = product;
  const own = place?.price?.cells[0];
  if (!own || !place) return false;
  const price = amountAt(settling, own);
  return columnsFor(settling, product, "price").some(
    (column) => column !== own.column && amountAt(settling, { tab, row: place.row, column }) === price,
  );
};

const askPrice = (settling: Settling): string[] => {
  const answers = said(settling, "newPrice");
  const wrong = answers.filter((ruling) => !isPriceCell(settling, ruling));
  const facts = saidTwice(wrong);
  if (facts.length) return facts;
  const open = misleading(settling).filter((one) => !answers.some((ruling) => isOfPlace(one, ruling)));
  const left = [
    ...open.filter((one) => !hasTwins(settling, one)),
    ...open.filter((one) => hasTwins(settling, one)),
  ];
  const isAgain = isLastOf(wrong, answers);
  const isPriced = left.some(({ place }) => place?.price);
  if (isPriced && (isAgain || answers.length < pricesAsked)) ask(settling, "newPrice", [left, isAgain]);
  return [];
};

const packTitle = /bulto|caja|pack|paquete|cant|unid|display|blister/;
const hasPacks = ({ reading, products }: Settling): boolean =>
  [...products.values()].some(isByPack) ||
  reading.tables.some(({ titles }) => [...titles.values()].some((title) => packTitle.test(foldCell(title))));

const packFacts = {
  unit: "El precio de la columna es de cada unidad, no del bulto.",
  pack: "El precio de la columna es del bulto: hay que dividirlo por las unidades que trae.",
};

const isReadByPack = ({ place }: Product): boolean => (place?.price?.scale ?? 1) < 1;

// The ones with a pack, if there is any, and what the recipe makes of their price.
const packsAsked = (settling: Settling): { asked: Product[]; read: "pack" | "unit" } => {
  const all = misleading(settling);
  const packs = all.filter(isByPack);
  const asked = packs.length ? packs : all;
  return { asked, read: asked.some(isReadByPack) ? "pack" : "unit" };
};

const askPack = (settling: Settling): string[] => {
  if (!hasPacks(settling)) return [];
  const { asked, read } = packsAsked(settling);
  const answers = said(settling, "newPack");
  const wrong = answers.filter(({ choice }) => choice.kind !== "per" || choice.of !== read);
  if (wrong.length > 1) return [packFacts[read === "pack" ? "unit" : "pack"]];
  if (wrong.length === answers.length)
    ask(settling, "newPack", [asked.slice(wrong.length), wrong.length > 0]);
  return [];
};

type VatChoice = Extract<Choice, { kind: "vat" }>;

// Of the VAT, what a person says twice is what counts: the readings only know what the sheet says.
const askVat = (settling: Settling, readings: (boolean | null)[]): boolean | null => {
  const answers = said(settling, "newVat").map(({ choice }) => (choice as VatChoice).isWithVat);
  const last = answers.at(-1);
  const isOther = last !== undefined && readings.some((one) => one !== null && one !== last);
  if (last !== undefined && (!isOther || answers.at(-2) === last)) return last;
  ask(settling, "newVat", [misleading(settling).slice(answers.length), isOther]);
  return null;
};

export const newFormatCauses = (settling: Settling, readings: (boolean | null)[]): NewFormat => {
  const facts = [...askPrice(settling), ...askPack(settling)];
  return { facts, isWithVat: askVat(settling, readings) };
};
