// RF-VE-16, RF-VE-17, ADR-0034 §4: the products of a notebook page's lines, without AI: the one a person picked last time for the
// same text; if not, the one the likeness is clear about, or the few alike to pick from.
import type { Kysely } from "kysely";
import { yieldTurn } from "@backend/app/auditChainTurn";
import { bestSellersOf } from "@backend/app/bestSellersOf";
import { markupsOf } from "@backend/app/markupsOf";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import { type Alike, alikeProducts } from "@shared/likeness/alikeProducts";
import { chooseAlike } from "@shared/likeness/chooseAlike";
import { isNearPrice } from "@shared/likeness/isNearPrice";
import { likeliest } from "@shared/likeness/likeliest";
import { likenessRules } from "@shared/likeness/likenessRules";
import type { NotebookLine } from "@shared/sales/types";
import { type PricedOption, pricedOptions } from "./pricedOptions";
import { readCatalogLikeness } from "./readCatalogLikeness";
import { type Remembered, rememberedProducts } from "./rememberedProducts";

type Db = Kysely<Database>;

export interface NotedProduct {
  text: string;
  price: number | null;
}

export type LinkedProduct = Pick<NotebookLine, "productId" | "product" | "match" | "options">;

interface Candidates extends NotedProduct {
  remembered: Remembered | undefined;
  alike: Alike<{ id: string }>[];
}

interface Shop {
  sellsAt: (product: { id: string }) => number;
  priced: ReadonlyMap<string, PricedOption>;
  markups: number[];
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
  sellsAt: Shop["sellsAt"],
): Promise<Candidates[]> => {
  const texts = lines.map(({ text }) => text);
  const remembered = await rememberedProducts(db, texts);
  const index = await readCatalogLikeness(db);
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
  const taken = (id: string, match: NotebookLine["match"]): LinkedProduct => ({
    ...{ productId: id, product: priced(id).option.name, match, options: [] },
  });
  if (remembered && !remembered.isOnlyShown) return taken(remembered.id, "remembered");
  const { chosen, options } = chooseAlike(alike, {
    sellsAt: shop.sellsAt,
    isNearPrice: ({ id }) => {
      const { facts, lastMarkup } = priced(id);
      return isNearPrice(price ?? 0, facts, [...shop.markups, ...(lastMarkup === null ? [] : [lastMarkup])]);
    },
  });
  if (chosen && !remembered) return taken(chosen.id, "likely");
  // The one remembered is no longer in its supplier's list, or says something else: the first to pick from, never chosen by itself.
  const ids = [remembered, chosen, ...options].flatMap((one) => (one ? [one.id] : []));
  const shown = [...new Set(ids)].slice(0, likenessRules.shownMost).map((id) => priced(id).option);
  return { productId: null, product: text, match: null, options: shown };
};

export const linkNotebook = async (
  db: Db,
  lines: readonly NotedProduct[],
  now: Date,
): Promise<LinkedProduct[]> => {
  const sellsAt = await sellsAtOf(db, now);
  const candidates = await candidatesOf(db, lines, sellsAt);
  const ids = candidates.flatMap(({ remembered, alike }) => [
    ...(remembered ? [remembered.id] : []),
    ...alike.map(({ product }) => product.id),
  ]);
  const priced = await pricedOptions(db, [...new Set(ids)]);
  const shop = { sellsAt, priced, markups: markupsOf(await readParams(db)) };
  return candidates.map((one) => linkOf(one, shop));
};
