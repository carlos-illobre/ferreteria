// CU-04 step 3, RF-LP-06: a list that does not say whether its prices include VAT waits for the user's answer,
// marked with the one given for the previous list of the same format, with a few rows to decide.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { businessDay } from "@backend/app/businessDay";
import { dayMonth } from "@shared/dates/dayMonth";
import type { VatQuestion } from "@shared/lists/types";
import type { ParsedList } from "./parsedList";

const money = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sampleRows = 3;

export const vatQuestion = async (
  db: Kysely<Database>,
  read: { parserId: string; list: ParsedList; fileName: string; upload: string },
): Promise<VatQuestion> => {
  const previous = await db
    .selectFrom("parser_vat")
    .select(["is_with_vat", "answered_at"])
    .where("parser_id", "=", read.parserId)
    .executeTakeFirst();
  return {
    supplier: read.list.supplier,
    file: read.fileName,
    readCount: read.list.products.length,
    previousHasVat: previous ? previous.is_with_vat === 1 : null,
    previousNote: previous
      ? `Marcado: lo que respondiste el ${dayMonth(businessDay(new Date(previous.answered_at)))}.`
      : "Primera lista de este formato: elegí la respuesta.",
    sample: read.list.products
      .slice(0, sampleRows)
      .map(({ code, name, listPriceE4 }) => [code, `${name} · $ ${money.format(listPriceE4 / 10_000)}`]),
    upload: read.upload,
  };
};
