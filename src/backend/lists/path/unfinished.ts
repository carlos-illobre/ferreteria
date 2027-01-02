// CU-04 RF-LP-21 ADR-0067 §7: «Sin terminar» in Planillas: the sheets on their way, with what each one waits for, in words; and how many wait for
// an answer, for the menu.
import type { Kysely } from "kysely";
import { importedWhen } from "@backend/app/importedWhen";
import { personName } from "@backend/app/personName";
import type { Database } from "@backend/db/schema";
import type { Unanswered, UnfinishedSheet } from "@shared/lists/sheetPathTypes";
import { readPath, type StoredPath } from "./pathStore";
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

type Texts = [text: string, next: string];

const working: () => Texts = () => ["La estamos procesando.", "Avisamos cuando termine."];

type Waiting = Exclude<ShownStep["kind"], "imported">;

const texts: {
  [Kind in Waiting]: (shown: Extract<ShownStep, { kind: Kind }>, who: string | null) => Texts;
} = {
  ...{ queued: working, processing: working },
  question: (shown, who) => {
    const { ask } = variantOf(shown, 0).question;
    return [who ? `${ask} ${who} no sabe.` : ask, anyone];
  },
  older: () => ["Es más vieja que la lista vigente.", anyone],
  noKey: ({ who }) => [
    "Falta la clave de la inteligencia artificial para aprender este formato.",
    `${who} la puede cargar.`,
  ],
  failed: ({ why, advice }) => [why, advice],
  importing: () => ["Ya está contestada.", "Se importa sola en unos segundos."],
};

const textOf = async (db: Kysely<Database>, { shown, work }: StoredPath): Promise<Texts> => {
  const who = work.unknownBy && (await personName(db, work.unknownBy));
  return texts[shown.kind as Waiting](shown as never, who);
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
    const path = await readPath(db, sheet_id);
    const { sheet, shown } = path;
    const [text, next] = await textOf(db, path);
    const name = supplierOf(path) ?? sheet.file_name;
    const uploadedAt = importedWhen(sheet.uploaded_at, now);
    sheets.push({ sheetId: sheet.id, name, file: sheet.file_name, uploadedAt, step: shown.kind, text, next });
  }
  return sheets;
};
