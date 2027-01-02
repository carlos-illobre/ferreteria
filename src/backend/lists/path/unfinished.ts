// CU-04 RF-LP-21 ADR-0067 §7: «Sin terminar» in Planillas: the sheets on their way, with what each one waits for, in words; and how many wait for
// an answer, for the menu.
import type { Kysely } from "kysely";
import { importedWhen } from "@backend/app/importedWhen";
import { personName } from "@backend/app/personName";
import type { Database } from "@backend/db/schema";
import type { Unanswered, UnfinishedSheet } from "@shared/lists/sheetPathTypes";
import { findPath, type StoredPath } from "./pathStore";
import type { ShownStep } from "./pathTypes";
import { supplierOf, variantOf } from "./shownPath";

const asking: ShownStep["kind"][] = ["question", "older"];

export const unanswered = async (db: Kysely<Database>): Promise<Unanswered> => {
  const { count } = await db
    .selectFrom("sheet_path")
    .select((eb) => eb.fn.countAll<number>().as("count"))
    .where("step", "in", asking)
    .executeTakeFirstOrThrow();
  return { count: Number(count) };
};

const anyone = "La puede contestar cualquiera que importe listas.";

const textOf = async (db: Kysely<Database>, { shown, work }: StoredPath): Promise<[string, string]> => {
  if (shown.kind === "question") {
    const { ask } = variantOf(shown, 0).question;
    const who = work.unknownBy && (await personName(db, work.unknownBy));
    return [who ? `${ask} ${who} no sabe.` : ask, anyone];
  }
  if (shown.kind === "older") return ["Es más vieja que la lista vigente.", anyone];
  if (shown.kind === "noKey")
    return [
      "Falta la clave de la inteligencia artificial para aprender este formato.",
      `${shown.who} la puede cargar.`,
    ];
  if (shown.kind === "failed") return [shown.why, shown.advice];
  return ["La estamos procesando.", "Avisamos cuando termine."];
};

export const unfinishedSheets = async (db: Kysely<Database>, now: Date): Promise<UnfinishedSheet[]> => {
  const rows = await db
    .selectFrom("sheet_path")
    .innerJoin("supplier_sheet", "supplier_sheet.id", "sheet_path.sheet_id")
    .select("sheet_id")
    .where("supplier_sheet.state", "!=", "current")
    .orderBy("supplier_sheet.uploaded_at", "desc")
    .execute();
  const sheets: UnfinishedSheet[] = [];
  for (const { sheet_id } of rows) {
    const path = await findPath(db, sheet_id);
    if (!path) continue;
    const { sheet, shown } = path;
    const [text, next] = await textOf(db, path);
    const name = (await supplierOf(db, path)) ?? sheet.file_name;
    const uploadedAt = importedWhen(sheet.uploaded_at, now);
    sheets.push({ sheetId: sheet.id, name, file: sheet.file_name, uploadedAt, step: shown.kind, text, next });
  }
  return sheets;
};
