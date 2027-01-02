// RF-LP-02 RF-LP-21 ADR-0067 §8: what decides the money of a new format is always asked, though both recipes agree: which cell is the
// price, over the products most likely to show a mistake; whether it is of the unit or of the pack; and whether it includes VAT. What a
// person says that the recipes do not is asked once more, with another product; said again, the recipe is the one that is wrong.
import { foldCell } from "../recipe/foldText";
import type { Cause, CauseKind, Product, Ruling } from "./causeTypes";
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

const isOfPlace = (product: Product, { place }: Ruling): boolean =>
  product.sheet === place?.tab && product.place?.row === place.row;

const isPriceCell = ({ products }: Settling, ruling: Ruling): boolean => {
  const { choice } = ruling;
  const product = [...products.values()].find((one) => isOfPlace(one, ruling));
  const cells = product?.place?.price?.cells ?? [];
  return choice.kind === "cell" && cells.some(({ column }) => column === choice.column);
};

const priceFact = ({ choice }: Ruling): string =>
  choice.kind === "cell"
    ? `El precio que pagamos está en la columna «${choice.title ?? choice.column + 1}».`
    : "El precio que pagamos no está en la columna elegida.";

const askPrice = (settling: Settling): string[] => {
  const answers = said(settling, "newPrice");
  const wrong = answers.filter((ruling) => !isPriceCell(settling, ruling));
  const twice = [...groupBy(wrong, priceFact)].find(([, rulings]) => rulings.length > 1);
  if (twice) return [twice[0]];
  const left = misleading(settling).filter((one) => !answers.some((ruling) => isOfPlace(one, ruling)));
  const isAgain = wrong.length > 0 && wrong.at(-1) === answers.at(-1);
  if (left.length && (answers.length < pricesAsked || isAgain)) ask(settling, "newPrice", [left, isAgain]);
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

const askPack = (settling: Settling): string[] => {
  if (!hasPacks(settling)) return [];
  const all = misleading(settling);
  const asked = all.some(isByPack) ? all.filter(isByPack) : all;
  const read = asked.some(({ place }) => (place?.price?.scale ?? 1) < 1) ? "pack" : "unit";
  const answers = said(settling, "newPack");
  const wrong = answers.filter(({ choice }) => choice.kind !== "per" || choice.of !== read);
  if (wrong.length > 1) return [packFacts[read === "pack" ? "unit" : "pack"]];
  if (wrong.length === answers.length)
    ask(settling, "newPack", [asked.slice(wrong.length), wrong.length > 0]);
  return [];
};

// Of the VAT, what a person says twice is what counts: the readings only know what the sheet says.
const askVat = (settling: Settling, readings: (boolean | null)[]): boolean | null => {
  const answers = said(settling, "newVat").flatMap(({ choice }) =>
    choice.kind === "vat" ? [choice.isWithVat] : [],
  );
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
