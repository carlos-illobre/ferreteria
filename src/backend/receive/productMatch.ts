// ADR-0034 §4, RF-CO-10: a line read from a delivery note linked to a product of its supplier, without AI. Sure by the supplier's code, by
// barcode or by its whole name. If not, a guess to be checked: of the ones with all that was read, the one that was ordered; the one its
// likeness is clear about (@shared/likeness); or the only one with most of its words, for a delivery note says more than the
// product. None: the ones like it to pick from, if any, or a provisional product (RF-CO-08).
import type { SoldBy } from "@shared/sell/types";
import { foldSearchText } from "@shared/catalog/foldSearchText";
import { type Alike, alikeProducts } from "@shared/likeness/alikeProducts";
import { chooseAlike } from "@shared/likeness/chooseAlike";
import { contradicts } from "@shared/likeness/contradicts";
import type { LikenessIndex } from "@shared/likeness/likenessIndex";
import { likenessRules } from "@shared/likeness/likenessRules";
import type { LikenessProduct } from "@shared/likeness/readProduct";
import { wordNearness } from "./wordNearness";

export interface SupplierProduct extends LikenessProduct {
  code: string | null;
  searchText: string;
  unitsPerPack: number | null;
  // RF-VE-18: empty, as the list says.
  soldBy: SoldBy;
  barcodes: string[];
}

export interface ReadLine {
  code: string | null;
  text: string;
}

export interface MatchFacts {
  products: SupplierProduct[];
  index: LikenessIndex<SupplierProduct>;
  // The products its open order has.
  ordered: ReadonlySet<string>;
}

export interface ProductMatch {
  product: SupplierProduct | null;
  // For a person to check.
  isGuess: boolean;
  // The ones like it, the one chosen included: to pick another.
  options: SupplierProduct[];
}

// Part of the read words a product must have.
const NEAR_ENOUGH = 0.6;

const sameCode = (one: string, other: string): boolean =>
  one.replace(/\s+/g, "").toUpperCase() === other.replace(/\s+/g, "").toUpperCase();

const byCode = (products: SupplierProduct[], code: string | null): SupplierProduct | undefined => {
  if (!code?.trim()) return undefined;
  return (
    products.find((product) => product.code !== null && sameCode(product.code, code)) ??
    products.find((product) => product.barcodes.some((barcode) => sameCode(barcode, code)))
  );
};

// Two that are called the same: nobody can say which one it is.
const only = <T>(some: readonly T[]): T | undefined => (some.length === 1 ? some[0] : undefined);

const byName = (products: SupplierProduct[], text: string): SupplierProduct | undefined => {
  const name = foldSearchText(text).trim();
  return only(products.filter((one) => !one.isDiscontinued && foldSearchText(one.name).trim() === name));
};

const byOrder = (alike: Alike<SupplierProduct>[], ordered: MatchFacts["ordered"]) =>
  only(alike.filter(({ hasAll, product }) => hasAll && !product.isDiscontinued && ordered.has(product.id)))
    ?.product;

const byWords = ({ products }: MatchFacts["index"], text: string): SupplierProduct | undefined => {
  const nearness = wordNearness(text);
  const scored = products.map((read) => ({ read, score: nearness(read.product) }));
  const best = scored.reduce((most, { score }) => Math.max(most, score), NEAR_ENOUGH);
  const nearest = scored.filter(
    ({ read, score }) => score === best && !read.product.isDiscontinued && !contradicts(text, read),
  );
  return only(nearest)?.read.product;
};

const guess = ({ index, ordered }: MatchFacts, text: string): ProductMatch => {
  const alike = alikeProducts(index, text).slice(0, likenessRules.candidates);
  // Of the ones alike as much, what was ordered first.
  const hints = {
    sellsAt: ({ id }: SupplierProduct) => Number(!ordered.has(id)),
    isNearPrice: () => false,
  };
  const { chosen, options } = chooseAlike(alike, hints);
  const product = byOrder(alike, ordered) ?? chosen ?? byWords(index, text);
  const shown = [...new Set([product ?? [], options].flat())].slice(0, likenessRules.shownMost);
  return { product: product ?? null, isGuess: product !== undefined, options: shown };
};

export const productMatch = (facts: MatchFacts, { code, text }: ReadLine): ProductMatch => {
  const sure = byCode(facts.products, code) ?? byName(facts.products, text);
  return sure ? { product: sure, isGuess: false, options: [] } : guess(facts, text);
};
