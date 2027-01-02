// RF-LP-21 ADR-0067 §7: the lists whose last answer nobody took back are imported once their wait is over, with no screen open and also after a
// restart. Each one is read again from its file: what changed meanwhile asks, and nothing is left half way.
import type { StartContext } from "@backend/app/featureModules";
import type { Clock } from "@backend/app/clock";
import { accessSetup } from "@backend/app/access";
import { permissionsOf } from "@modules/access/server/permissionsOf";
import { canAny } from "@modules/access/shared/can";
import { recordFailure } from "@backend/app/recordFailure";
import { auditLateImport } from "../auditImport";
import { endStep, movePath } from "./movePath";
import { findPath, savePath, type StoredPath } from "./pathStore";
import type { LastSaid, PathRun, ShownStep } from "./pathTypes";
import { resultOf } from "./resultOf";
import { queuedSheets } from "./queuedSheets";
import { sheetLock } from "@backend/app/sheetLock";

const broken: ShownStep = {
  ...{ kind: "failed", why: "No se pudo importar la planilla." },
  advice: "No se cambió ningún precio. Probá otra vez, o avisale a quien mantiene Ferrebress.",
};

const importNow = async (start: StartContext, { sheet, work }: StoredPath): Promise<void> => {
  const { userId } = work.last as LastSaid;
  const run: PathRun = { ...start, sheet, work, userId };
  const permissions = await permissionsOf(start.db, userId, accessSetup);
  // Taken away meanwhile: what was asked waits for somebody else, as if it had not been answered.
  if (!canAny(permissions, ["lists.import"])) {
    const { before, shown } = work.last as LastSaid;
    return endStep({ ...run, work: before }, shown);
  }
  try {
    // Its wait is over, whatever the clock says.
    work.importsAt = start.clock().toISOString();
    const { kind } = await movePath(run);
    if (kind === "imported") await auditLateImport(run, userId);
  } catch (error) {
    await endStep(run, broken);
    await recordFailure(start, { where: "planilla contestada", error });
  }
};

// The server stopped right after saving it: only its end was not told.
const tellImported = async (start: StartContext, { sheet, work }: StoredPath): Promise<null> => {
  const { userId } = work.last as LastSaid;
  const run: PathRun = { ...start, sheet, work, userId };
  const { id } = await start.db
    .selectFrom("list_import")
    .select("id")
    .where("file_hash", "=", sheet.file_hash)
    .orderBy("imported_at", "desc")
    .executeTakeFirstOrThrow();
  await savePath(run, { kind: "imported", result: await resultOf(run, id) });
  return null;
};

// Milliseconds until it is due; null: it is not waiting any more.
const turnOf = (start: StartContext, sheetId: string, clock: Clock): Promise<number | null> =>
  sheetLock(sheetId, async () => {
    const path = await findPath(start.db, sheetId);
    if (path?.shown.kind !== "importing") return null;
    if (path.sheet.state === "current") return tellImported(start, path);
    const left = Date.parse(path.shown.at) - clock().getTime();
    if (left > 0) return left;
    await importNow(start, path);
    return null;
  });

// The ones that are due; returns how long until the next one.
// clock: by which the wait is over; the import is dated by the server's own.
export const importDue = async (start: StartContext, clock = start.clock): Promise<number | null> => {
  const rows = await start.db
    .selectFrom("sheet_path")
    .select("sheet_id")
    .where("step", "=", "importing")
    .orderBy("updated_at")
    .execute();
  let next: number | null = null;
  for (const { sheet_id } of rows) {
    const left = await turnOf(start, sheet_id, clock);
    if (left !== null) next = Math.min(next ?? left, left);
  }
  return next;
};

// Armed, that time did pass, whatever the clock says by then: one set back must not leave a list waiting.
const clockFrom = ({ clock }: StartContext, ms: number): Clock => {
  const due = clock().getTime() + ms;
  return () => new Date(Math.max(clock().getTime(), due));
};

let timer: NodeJS.Timeout | undefined;

const goOn = (start: StartContext, clock: Clock): void => {
  void importDue(start, clock)
    .then((next) => {
      if (next !== null) wakeIn(start, next);
    })
    .catch((error: unknown) => recordFailure(start, { where: "planilla contestada", error }));
};

const wakeIn = (start: StartContext, ms: number): void => {
  const clock = clockFrom(start, ms);
  clearTimeout(timer);
  timer = setTimeout(() => goOn(start, clock), ms).unref();
};

export const importTimer = {
  // Nobody waits for it.
  wake: ({ db, clock, filesDir }: StartContext): void => goOn({ db, clock, filesDir }, clock),
};

queuedSheets.onImporting = importTimer.wake;
