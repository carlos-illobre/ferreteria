// RF-VE-17: what the paper sales about to be saved teach, read once and before their transaction: what a person picked or confirmed for
// each text, and the texts already remembered that were used again; one chosen by itself that nobody touched teaches nothing. No
// personal data: a text with a word of a customer's name is not kept, nor one that could not be read whole.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { likenessKey } from "@shared/likeness/likenessKey";
import { readLikeness } from "@shared/likeness/readLikeness";
import { readingLimits } from "@shared/reading/readingLimits";
import type { PaperSales } from "@shared/sales/types";
import { namesSomeone } from "./namesSomeone";
import { rememberedProducts } from "./rememberedProducts";
import { wordsOfNames } from "./wordsOfNames";

type Db = Kysely<Database>;
type PaperLine = PaperSales["sales"][number]["lines"][number];

interface Noted {
  text: string;
  productId: string;
  isPicked: boolean;
}

export interface Picks {
  picked: { key: string; productId: string }[];
  // The keys used again.
  used: string[];
}

const notedOf = ({ noted, productId }: PaperLine): Noted[] =>
  noted && !noted.text.includes("?") ? [{ ...noted, productId }] : [];

const pickedOf = async (db: Db, picks: Noted[]): Promise<Picks["picked"]> => {
  const customers = await db.selectFrom("customer").select("name").execute();
  const people = wordsOfNames(customers.map(({ name }) => name));
  const products = await db
    .selectFrom("product")
    .select(["id", "name", "brand"])
    .where("id", "in", ["", ...picks.map(({ productId }) => productId)])
    .execute();
  const sayings = new Map(products.map(({ id, name, brand }) => [id, [name, brand].join(" ")]));
  return (
    picks
      // Only a measure, or nothing: it says no product.
      .filter(({ text }) => readLikeness(text).words.length > 0)
      .filter(({ text, productId }) => !namesSomeone(text, people, sayings.get(productId) as string))
      .map(({ text, productId }) => ({ key: likenessKey(text), productId }))
  );
};

export const picksOf = async (db: Db, paper: PaperSales): Promise<Picks> => {
  // RNF-30: no more than the lines a page has.
  const noted = paper.sales.flatMap(({ lines }) => lines.flatMap(notedOf)).slice(0, readingLimits.lines);
  const untouched = noted.filter(({ isPicked }) => !isPicked);
  const remembered = await rememberedProducts(
    db,
    untouched.map(({ text }) => text),
  );
  const used = untouched.filter(({ text, productId }) => remembered.get(text)?.id === productId);
  const picks = noted.filter(({ isPicked }) => isPicked);
  return { picked: await pickedOf(db, picks), used: used.map(({ text }) => likenessKey(text)) };
};
