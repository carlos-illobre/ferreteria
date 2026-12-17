// POST /api/sales/readNotebook (CU-10, CU-18, RF-VE-05; ADR-0034): the photo of a notebook page of paper sales,
// read. Each line is linked to the one product of the catalog that has every word read (none or several: the
// seller picks it) and to the customer it names (without case nor accents, one name inside the other). The
// page's day is kept only within the days back of Administración.
import type { Context } from "hono";
import type { Kysely } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import { readPhoto } from "@backend/reading/readPhoto";
import { foldSearchText } from "@shared/catalog/foldSearchText";
import { addDays } from "@shared/dates/addDays";
import { dayMonth } from "@shared/dates/dayMonth";
import type { NotebookReading } from "@shared/sales/notebookReadingSchema";
import type { PhotoReading } from "@shared/reading/types";
import type { NotebookLine, NotebookPage } from "@shared/sales/types";

type Db = Kysely<Database>;
type ReadLine = NotebookReading["lines"][number];

const productOf = async (db: Db, read: string | null): Promise<{ id: string; name: string } | null> => {
  const words = foldSearchText(read ?? "")
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return null;
  const found = await words
    .reduce((query, word) => query.where("search_text", "like", `%${word}%`), db.selectFrom("product"))
    .select(["id", "name"])
    .where("status", "!=", "notForSale")
    .where("linked_product_id", "is", null)
    .limit(2)
    .execute();
  const [only, another] = found;
  return only && !another ? only : null;
};

const isNamed = (read: string, name: string): boolean => {
  const [one, other] = [foldSearchText(read.trim()), foldSearchText(name)];
  return one !== "" && (one.includes(other) || other.includes(one));
};

// As the sheet's fields take it: «2,5»; empty when it could not be read.
const quantityText = (quantity: number | null): string =>
  quantity === null ? "" : String(quantity).replace(".", ",");

const customerIdOf = (read: string | null, customers: { id: string; name: string }[]): string | null =>
  customers.find(({ name }) => isNamed(read ?? "", name))?.id ?? null;

const lineOf = async (
  db: Db,
  line: ReadLine,
  customers: { id: string; name: string }[],
): Promise<NotebookLine> => {
  const product = await productOf(db, line.product);
  const linked = product
    ? { productId: product.id, product: product.name }
    : { productId: null, product: line.product ?? "" };
  return {
    ...{ written: line.written, ...linked, quantity: quantityText(line.quantity), price: line.price },
    ...{ paymentMethod: line.paymentMethod ?? "cash", customerId: customerIdOf(line.customer, customers) },
  };
};

const dayInReach = async (db: Db, day: string | null, now: Date): Promise<string | null> => {
  const today = businessDay(now);
  const back = (await readParams(db)).paperDays / 10_000;
  return day && day <= today && day >= addDays(today, -back) ? day : null;
};

export const readNotebook = async (c: Context<AppEnv>): Promise<PhotoReading<NotebookPage>> => {
  const { db } = c.var;
  const { readingId, document, spend } = await readPhoto(c, "notebook");
  const customers = await db.selectFrom("customer").select(["id", "name"]).orderBy("name").execute();
  const lines = [];
  for (const line of document.lines) lines.push(await lineOf(db, line, customers));
  const day = await dayInReach(db, document.day, c.var.clock());
  return { readingId, document: { head: day ? dayMonth(day) : "", day, lines }, spend };
};
