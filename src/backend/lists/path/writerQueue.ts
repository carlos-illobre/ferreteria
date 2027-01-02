// RF-LP-02 ADR-0067 §7 §9: the sheets whose recipe has to be written, one at a time and in the background: nobody waits with the screen open,
// and what a restart cuts is written again from the start of its turn. A service that does not answer is asked again later.
import type { Kysely } from "kysely";
import type { StartContext } from "@backend/app/featureModules";
import { recordFailure } from "@backend/app/recordFailure";
import type { Database } from "@backend/db/schema";
import { writerInUse, type WriterInUse } from "@backend/reading/writerInUse";
import { sampleApart } from "../apart/readApart";
import { writeRecipe, type SheetToWrite, type WrittenRecipe } from "../writer/writeRecipe";
import { endStep, movePath } from "./movePath";
import { queuedSheets } from "./queuedSheets";
import { findPath, savePath } from "./pathStore";
import type { PathRun, ShownStep } from "./pathTypes";
import { bytesOf } from "./readSheet";
import { sheetLock } from "./sheetLock";

const retryMs = 10 * 60_000;

const firstQueued = async (db: Kysely<Database>): Promise<string | null> => {
  const row = await db
    .selectFrom("sheet_path")
    .select("sheet_id")
    .where("step", "in", ["queued", "processing"])
    .orderBy("updated_at")
    .executeTakeFirst();
  return row?.sheet_id ?? null;
};

const failures: Record<"cannot" | "noGood" | "overCap" | "noAnswer", (why: string) => ShownStep> = {
  cannot: (why) => ({
    ...{ kind: "failed", why },
    advice: "No se cambió ningún precio. Pedile al proveedor la lista como una tabla, con sus títulos.",
  }),
  noGood: () => ({
    ...{ kind: "failed", why: "No pudimos aprender a leer esta planilla." },
    advice: "No se cambió ningún precio. Probá otra vez, o avisale a quien mantiene Ferrebress.",
  }),
  overCap: () => ({
    ...{ kind: "failed", why: "Se llegó al tope de gasto en inteligencia artificial de este mes." },
    advice: "Quien administra los parámetros puede subirlo; después, tocá «Probar otra vez».",
  }),
  noAnswer: () => ({ kind: "queued", isFirstTime: true }),
};

type Written = Extract<WrittenRecipe, { kind: "written" }>;
type NotWritten = Exclude<WrittenRecipe, Written>;

// A service that did not answer leaves the sheet as it was: it is asked again, as many times as it takes.
const countedOf = ({ kind, calls }: WrittenRecipe): number => (kind === "noAnswer" ? 0 : calls);

// Apart: the second one is not told of the first, and the first's doubts are the ones asked.
const writeBoth = async (
  run: PathRun,
  writer: WriterInUse,
  sheet: SheetToWrite,
): Promise<[Written, Written] | NotWritten> => {
  const { work } = run;
  const first = await writeRecipe(run, writer, sheet);
  work.calls += countedOf(first);
  if (first.kind !== "written") return first;
  const second = await writeRecipe(run, writer, { ...sheet, fault: null });
  work.calls += countedOf(second);
  return second.kind === "written" ? [first, second] : second;
};

// Whether it has to be asked again later.
const write = async (run: PathRun, writer: WriterInUse): Promise<boolean> => {
  const { work, sheet, filesDir } = run;
  const bytes = await bytesOf(filesDir, sheet);
  const sample = await sampleApart(bytes, sheet.file_kind, sheet.file_name);
  const asked = { bytes, kind: sheet.file_kind, fileName: sheet.file_name, sample };
  const both = await writeBoth(run, writer, { ...asked, told: work.told, fault: work.fault });
  if (!Array.isArray(both)) {
    await endStep(run, failures[both.kind]("why" in both ? both.why : ""));
    return both.kind === "noAnswer";
  }
  const [first, second] = both;
  // Asked once: with the answers, it is written again.
  const doubts = work.told.length ? [] : first.doubts;
  const draft = { recipe: first.recipe, second: second.recipe, model: writer.model };
  Object.assign(work, { draft, doubts, fault: null });
  await movePath(run);
  return false;
};

const writeNext = async (start: StartContext, sheetId: string): Promise<boolean> =>
  sheetLock(sheetId, async () => {
    const path = await findPath(start.db, sheetId);
    if (!path || !["queued", "processing"].includes(path.shown.kind)) return false;
    const { sheet, work } = path;
    const run: PathRun = { ...start, sheet, work, userId: path.userId };
    const writer = await writerInUse(start);
    if (!writer) {
      await movePath(run);
      return false;
    }
    await savePath(run, { kind: "processing", isFirstTime: work.redoOf === null });
    return write(run, writer).catch(async (error: unknown) => {
      // It is not tried again by itself: it would fail the same way.
      await endStep(run, failures.noGood(""));
      throw error;
    });
  });

let isWriting = false;
// Another one came while the last was being looked for.
let isAsked = false;

const writeAll = async (start: StartContext): Promise<void> => {
  isAsked = false;
  for (let id = await firstQueued(start.db); id; id = await firstQueued(start.db))
    if (await writeNext(start, id)) {
      setTimeout(() => writerQueue.wake(start), retryMs).unref();
      return;
    }
};

export const writerQueue = {
  // Nobody waits for it: what fails goes to Anomalías, and it is tried again with the next one or at the next start.
  wake: ({ db, clock, filesDir }: StartContext): void => {
    isAsked = true;
    if (isWriting) return;
    isWriting = true;
    const start = { db, clock, filesDir };
    void writeAll(start)
      .catch((error: unknown) => recordFailure(start, { where: "receta de una planilla", error }))
      .finally(() => {
        isWriting = false;
        if (isAsked) writerQueue.wake(start);
      });
  },
};

queuedSheets.onQueued = writerQueue.wake;
