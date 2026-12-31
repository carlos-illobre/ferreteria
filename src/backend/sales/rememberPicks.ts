// RF-VE-17: when the paper sales are saved, what a person picked or confirmed for each text is remembered, in place of what was;
// one chosen by itself that nobody touched teaches nothing, but one already remembered that was used again is not forgotten. No
// personal data: a text with a word of a customer's name is not kept, nor one that could not be read whole.
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import { likenessKey } from "@shared/likeness/likenessKey";
import type { PaperSales } from "@shared/sales/types";
import { namesSomeone } from "./namesSomeone";
import { rememberedProducts } from "./rememberedProducts";

type PaperLine = PaperSales["sales"][number]["lines"][number];

interface Noted {
  text: string;
  productId: string;
  isPicked: boolean;
}

const notedOf = ({ noted, productId }: PaperLine): Noted[] =>
  noted && !noted.text.includes("?") ? [{ ...noted, productId }] : [];

const keep = async (trx: Transaction<Database>, { text, productId }: Noted, day: string): Promise<void> => {
  const last = await trx
    .selectFrom("paper_text")
    .select(["product_id", "times"])
    .where("text", "=", text)
    .executeTakeFirst();
  const times = last?.product_id === productId ? last.times + 1 : 1;
  const picked = { product_id: productId, times, last_day: day };
  await trx
    .insertInto("paper_text")
    .values({ text, ...picked })
    .onConflict((conflict) => conflict.column("text").doUpdateSet(picked))
    .execute();
};

const picksOf = async (trx: Transaction<Database>, picks: Noted[]): Promise<Noted[]> => {
  const customers = await trx.selectFrom("customer").select("name").execute();
  const names = customers.map(({ name }) => name);
  const products = await trx
    .selectFrom("product")
    .select(["id", "name", "brand"])
    .where("id", "in", ["", ...picks.map(({ productId }) => productId)])
    .execute();
  const sayings = new Map(products.map(({ id, name, brand }) => [id, [name, brand].join(" ")]));
  return (
    picks
      .filter(({ text, productId }) => !namesSomeone(text, names, sayings.get(productId) as string))
      .map((pick) => ({ ...pick, text: likenessKey(pick.text) }))
      // Only a measure, or nothing: it says no product.
      .filter(({ text }) => /^[a-z]/.test(text))
  );
};

export const rememberPicks = async (
  trx: Transaction<Database>,
  paper: PaperSales,
  today: string,
): Promise<void> => {
  const noted = paper.sales.flatMap(({ lines }) => lines.flatMap(notedOf));
  const picks = noted.filter(({ isPicked }) => isPicked);
  const untouched = noted.filter(({ isPicked }) => !isPicked);
  const remembered = await rememberedProducts(
    trx,
    untouched.map(({ text }) => text),
  );
  const used = untouched.filter(({ text, productId }) => remembered.get(text)?.id === productId);
  const keys = used.map(({ text }) => likenessKey(text));
  await trx
    .updateTable("paper_text")
    .set({ last_day: today })
    .where("text", "in", ["", ...keys])
    .execute();
  for (const pick of await picksOf(trx, picks)) await keep(trx, pick, today);
};
