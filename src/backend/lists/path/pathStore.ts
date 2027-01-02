// CU-04 RF-LP-02 ADR-0067 §7: the path of each sheet in the database, and telling the open screens that it is in another step.
import type { Kysely, Selectable } from "kysely";
import { events } from "@backend/app/events";
import type { Database } from "@backend/db/schema";
import type { SheetWithFile } from "@backend/db/tables/lists";
import { ApiError } from "@modules/request-guard/server/apiError";
import { newWork, type PathRun, type PathWork, type SheetRow, type ShownStep } from "./pathTypes";

export interface StoredPath {
  sheet: SheetRow;
  work: PathWork;
  shown: ShownStep;
  round: number;
  // Who uploaded it.
  userId: string | null;
}

const pathOf = (row: Selectable<Database["sheet_path"]>, sheet: SheetRow): StoredPath => ({
  sheet,
  work: { ...newWork(), ...(JSON.parse(row.work) as Partial<PathWork>) },
  shown: JSON.parse(row.shown) as ShownStep,
  ...{ round: row.round, userId: row.user_id },
});

export const findPath = async (db: Kysely<Database>, sheetId: string): Promise<StoredPath | null> => {
  const [row, sheet] = [
    await db.selectFrom("sheet_path").selectAll().where("sheet_id", "=", sheetId).executeTakeFirst(),
    await db
      .selectFrom("supplier_sheet")
      .selectAll()
      .where("id", "=", sheetId)
      .where("file_hash", "is not", null)
      .$narrowType<SheetWithFile>()
      .executeTakeFirst(),
  ];
  return row && sheet ? pathOf(row, sheet) : null;
};

export const readPath = async (db: Kysely<Database>, sheetId: string): Promise<StoredPath> => {
  const path = await findPath(db, sheetId);
  if (!path) throw new ApiError(404, "sheet_not_found", "The sheet is not kept any more.");
  return path;
};

// What to say to whoever is in another screen.
const noticeOf = ({ sheet }: PathRun, { kind }: ShownStep): { text: string; action: string } | null => {
  const file = `«${sheet.file_name}»`;
  if (kind === "question" || kind === "older")
    return { text: `Una pregunta sobre la planilla ${file}`, action: "Contestar" };
  if (kind === "failed") return { text: `No se pudo leer la planilla ${file}`, action: "Ver" };
  return kind === "imported" ? { text: `Se importó la planilla ${file}`, action: "Ver" } : null;
};

export const savePath = async (run: PathRun, shown: ShownStep): Promise<void> => {
  const { db, clock, sheet, work, userId } = run;
  const values = {
    ...{ step: shown.kind, shown: JSON.stringify(shown), work: JSON.stringify(work) },
    updated_at: clock().toISOString(),
  };
  await db
    .insertInto("sheet_path")
    .values({ sheet_id: sheet.id, round: 0, user_id: userId, ...values })
    .onConflict((conflict) =>
      conflict.column("sheet_id").doUpdateSet((eb) => ({ ...values, round: eb("sheet_path.round", "+", 1) })),
    )
    .execute();
  events.sendAll("listSheetChanged", {
    ...{ sheetId: sheet.id, step: shown.kind, notice: noticeOf(run, shown) },
  });
};
