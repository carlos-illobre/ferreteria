// POST /api/sales/readNotebook (CU-10, CU-18, RF-VE-05; ADR-0034): the photo of a notebook page of paper sales,
// read. Each line comes with its product or the few to pick it from (linkNotebook, RF-VE-16, RF-VE-17) and
// the only customer it names (onlyNamed). The page's day is kept only within the days back of Administración. Not read (no provider chosen, RF-GE-10): without
// a document.
import type { Context } from "hono";
import type { Kysely } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { onlyNamed } from "@backend/app/onlyNamed";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import { readPhoto } from "@backend/reading/readPhoto";
import { addDays } from "@modules/es-ar/shared/addDays";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { NotebookReading } from "@shared/sales/notebookReadingSchema";
import type { PhotoReading } from "@shared/reading/types";
import type { NotebookLine, NotebookPage } from "@shared/sales/types";
import { type LinkedProduct, linkNotebook } from "./linkNotebook";
import { namesSomeone } from "./namesSomeone";
import { wordsOfNames } from "./wordsOfNames";

interface Customer {
  id: string;
  name: string;
}

type Db = Kysely<Database>;
type ReadLine = NotebookReading["lines"][number];

// As the sheet's fields take it: «2,5»; empty when it could not be read.
const quantityText = (quantity: number | null): string =>
  quantity === null ? "" : String(quantity).replace(".", ",");

const customerIdOf = ({ customer }: ReadLine, customers: Customer[]): string | null =>
  onlyNamed(customer, customers)?.id ?? null;

const productRead = ({ product }: ReadLine): string => product?.trim() ?? "";

// RF-VE-17: with who bought it in it, it is only shown.
const notedOf = (line: ReadLine): string | null => {
  const product = productRead(line);
  return product === "" || namesSomeone(product, wordsOfNames([line.customer ?? ""]), "") ? null : product;
};

const lineOf = (line: ReadLine, linked: LinkedProduct, customers: Customer[]): NotebookLine => ({
  ...{ written: line.written, ...linked, noted: notedOf(line) },
  ...{ quantity: quantityText(line.quantity), price: line.price },
  ...{ paymentMethod: line.paymentMethod ?? "cash", customerId: customerIdOf(line, customers) },
});

const dayInReach = async (db: Db, day: string | null, now: Date): Promise<string | null> => {
  const today = businessDay(now);
  const back = (await readParams(db)).paperDays / 10_000;
  return day && day <= today && day >= addDays(today, -back) ? day : null;
};

export const readNotebook = async (c: Context<AppEnv>): Promise<PhotoReading<NotebookPage>> => {
  const { db } = c.var;
  const { readingId, document, spend } = await readPhoto(c, "notebook");
  if (!document) return { readingId, document, spend };
  const customers = await db.selectFrom("customer").select(["id", "name"]).orderBy("name").execute();
  const now = c.var.clock();
  const noted = document.lines.map((line) => ({ text: productRead(line), price: line.price }));
  const linked = await linkNotebook(db, noted, now);
  const lines = document.lines.map((line, at) => lineOf(line, linked[at] as LinkedProduct, customers));
  const day = await dayInReach(db, document.day, now);
  return { readingId, document: { head: day ? dayMonth(day) : "", day, lines }, spend };
};
