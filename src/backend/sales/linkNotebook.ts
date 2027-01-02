// RF-VE-16, RF-VE-17, ADR-0034 §4: the products of a notebook page's lines, without AI: the one a person picked last time for the
// same text; if not, the one the likeness is clear about, or the few alike to pick from. What takes time, the catalog, is made
// ready once for each reading, and links its lines one by one as they come and all together at the end.
import type { Kysely } from "kysely";
import { yieldTurn } from "@backend/app/auditChainTurn";
import { bestSellersOf } from "@backend/app/bestSellersOf";
import { markupsOf } from "@backend/app/markupsOf";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import type { LikenessIndex } from "@shared/likeness/likenessIndex";
import type { LikenessProduct } from "@shared/likeness/readProduct";
import { type Alike, alikeProducts } from "@shared/likeness/alikeProducts";
import { chooseAlike } from "@shared/likeness/chooseAlike";
import { isNearPrice } from "@shared/likeness/isNearPrice";
import { likeliest } from "@shared/likeness/likeliest";
import { likenessRules } from "@shared/likeness/likenessRules";
import type { NotebookLine } from "@shared/sales/types";
import { priceFactsFor } from "@shared/sell/priceFactsFor";
import { type PricedOption, pricedOptions } from "./pricedOptions";
import { readCatalogLikeness } from "./readCatalogLikeness";
import { type Remembered, rememberedProducts } from "./rememberedProducts";

type Db = Kysely<Database>;

export interface NotedProduct {
  text: string;
  price: number | null;
}

export type LinkedProduct = Pick<
  NotebookLine,
  "productId" | "product" | "match" | "options" | "unit" | "content"
>;

interface Candidates extends NotedProduct {
  remembered: Remembered | undefined;
  alike: Alike<{ id: string }>[];
}

interface ReadyShop {
  index: LikenessIndex<LikenessProduct>;
  sellsAt: (product: { id: string }) => number;
  markups: number[];
}

interface Shop extends ReadyShop {
  priced: ReadonlyMap<string, PricedOption>;
}

// From 0, the one that sells most, to 1, one not sold (RF-VE-14).
const sellsAtOf = async (db: Db, now: Date): Promise<Shop["sellsAt"]> => {
  const { ids } = await bestSellersOf(db, now);
  const places = new Map(ids.map((id, at) => [id, at / ids.length]));
  return ({ id }) => places.get(id) ?? 1;
};

const candidatesOf = async (
  db: Db,
  lines: readonly NotedProduct[],
  { index, sellsAt }: ReadyShop,
): Promise<Candidates[]> => {
  const texts = lines.map(({ text }) => text);
  const remembered = await rememberedProducts(db, texts);
  const candidates: Candidates[] = [];
  for (const line of lines) {
    const alike = likeliest(alikeProducts(index, line.text), sellsAt);
    candidates.push({ ...line, remembered: remembered.get(line.text), alike });
    await yieldTurn();
  }
  return candidates;
};

const linkOf = ({ text, price, remembered, alike }: Candidates, shop: Shop): LinkedProduct => {
  const priced = (id: string): PricedOption => shop.priced.get(id) as PricedOption;
  const taken = (id: string, match: NotebookLine["match"]): LinkedProduct => {
    const { name, unit, content } = priced(id).option;
    return { productId: id, product: name, match, options: [], ...(unit ? { unit, content } : {}) };
  };
  if (remembered && !remembered.isOnlyShown) return taken(remembered.id, "remembered");
  const { chosen, options } = chooseAlike(alike, {
    sellsAt: shop.sellsAt,
    isNearPrice: ({ id }) => {
      const { facts, lastMarkup } = priced(id);
      const markups = [...shop.markups, ...(lastMarkup === null ? [] : [lastMarkup])];
      // RF-VE-18: of one sold by the kilo, the price of the bag says it is that one too.
      return [facts, priceFactsFor({}, facts)].some((each) => isNearPrice(price ?? 0, each, markups));
    },
  });
  if (chosen && !remembered) return taken(chosen.id, "likely");
  // The one remembered is no longer in its supplier's list, or says something else: the first to pick from, never chosen by itself.
  const ids = [remembered, chosen, ...options].flatMap((one) => (one ? [one.id] : []));
  const shown = [...new Set(ids)].slice(0, likenessRules.shownMost).map((id) => priced(id).option);
  return { productId: null, product: text, match: null, options: shown };
};

const linkLines = async (
  db: Db,
  lines: readonly NotedProduct[],
  ready: ReadyShop,
): Promise<LinkedProduct[]> => {
  const candidates = await candidatesOf(db, lines, ready);
  const ids = candidates.flatMap(({ remembered, alike }) => [
    ...(remembered ? [remembered.id] : []),
    ...alike.map(({ product }) => product.id),
  ]);
  const priced = await pricedOptions(db, [...new Set(ids)]);
  return candidates.map((one) => linkOf(one, { ...ready, priced }));
};

export type LinkNotebook = (lines: readonly NotedProduct[]) => Promise<LinkedProduct[]>;

export const linkNotebook = async (db: Db, now: Date): Promise<LinkNotebook> => {
  const sellsAt = await sellsAtOf(db, now);
  const markups = markupsOf(await readParams(db));
  const ready = { index: await readCatalogLikeness(db), sellsAt, markups };
  return (lines) => linkLines(db, lines, ready);
};
