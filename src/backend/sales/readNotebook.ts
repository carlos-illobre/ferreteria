// POST /api/sales/readNotebook (CU-10, CU-18, RF-VE-05; ADR-0034): the photo of a notebook page of paper sales,
// read. Each line comes with its product or the few to pick it from (linkNotebook, RF-VE-16, RF-VE-17) and
// the only customer it names (onlyNamed), and each one as it is read, to whoever sees it live (ADR-0034 §9). The page's day is kept only within the days back of Administración. Not read (no provider chosen, RF-GE-10): without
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

type ShowLines = (lines: ReadLine[]) => Promise<NotebookLine[]>;

const linesShown = async (db: Db, now: Date): Promise<ShowLines> => {
  const customers = await db.selectFrom("customer").select(["id", "name"]).orderBy("name").execute();
  const link = await linkNotebook(db, now);
  return async (lines) => {
    const linked = await link(lines.map((line) => ({ text: productRead(line), price: line.price })));
    return lines.map((line, at) => lineOf(line, linked[at] as LinkedProduct, customers));
  };
};

// The catalog is made ready once, while the AI looks at the photo. Its failure is of whoever waits for it.
const readyOnce = (c: Context<AppEnv>): (() => Promise<ShowLines>) => {
  let ready: Promise<ShowLines> | undefined;
  return () => {
    ready ??= linesShown(c.var.db, c.var.clock());
    ready.catch(() => undefined);
    return ready;
  };
};

export const readNotebook = async (c: Context<AppEnv>): Promise<PhotoReading<NotebookPage>> => {
  const ready = readyOnce(c);
  const { readingId, document, spend } = await readPhoto(c, "notebook", {
    whileLooking: () => void ready(),
    shown: async (line) => (await (await ready())([line]))[0],
  });
  if (!document) return { readingId, document, spend };
  const lines = await (await ready())(document.lines);
  const day = await dayInReach(c.var.db, document.day, c.var.clock());
  return { readingId, document: { head: day ? dayMonth(day) : "", day, lines }, spend };
};
