// RF-LP-20 ADR-0067 §5: a list that is older than the one in force never applies itself: by the day in its name, because it was replaced
// before, or because it was waiting while a newer one came in.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import type { OlderSheet } from "@shared/lists/sheetPathTypes";
import { dayInName } from "../dayInName";
import type { InForce } from "../settle/inForce";
import type { SheetRow } from "./pathTypes";

const dayText = (day: string): string => day.split("-").reverse().join("/");

const wasReplaced = async (db: Kysely<Database>, hash: string): Promise<boolean> =>
  (await db.selectFrom("list_import").select("id").where("file_hash", "=", hash).executeTakeFirst()) !==
  undefined;

// null: their names say nothing of which one is older.
const orderOf = (day: string | null, own: string | null): boolean | null =>
  day === null || own === null || day === own ? null : day < own;

// By its name it may only be older; a name of the same day, or without one, says nothing of which came last.
const isOlder = async (db: Kysely<Database>, sheet: SheetRow, inForce: InForce): Promise<boolean> => {
  // «Rehacer la receta» works over a copy of the one in force.
  if (sheet.file_hash === inForce.fileHash) return false;
  if (await wasReplaced(db, sheet.file_hash)) return true;
  return orderOf(dayInName(sheet.file_name), inForce.day) ?? sheet.uploaded_at < inForce.uploadedAt;
};

export const olderSheet = async (
  db: Kysely<Database>,
  sheet: SheetRow,
  { inForce, supplier }: { inForce: InForce | undefined; supplier: string },
): Promise<OlderSheet | null> => {
  if (!inForce || !(await isOlder(db, sheet, inForce))) return null;
  const day = dayInName(sheet.file_name) ?? businessDay(new Date(sheet.uploaded_at));
  const own = inForce.day ?? businessDay(new Date(inForce.importedAt));
  return {
    uploaded: { day: dayText(day), file: sheet.file_name },
    inForce: { day: dayText(own), by: null },
    note: `Si importás esta, los ${formatThousands(inForce.products.length)} productos de ${supplier} vuelven a los precios que dice.`,
  };
};
