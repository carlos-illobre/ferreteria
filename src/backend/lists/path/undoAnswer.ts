// POST /api/lists/undoAnswer (CU-04 RF-LP-21, ADR-0067 §7): «Deshacer»: the last answer, or decision, is taken back and what was asked comes again.
// Only by whoever gave it, and until the list is imported.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { SheetPath, UndoAnswer } from "@shared/lists/sheetPathTypes";
import { endStep } from "./movePath";
import { readPath } from "./pathStore";
import { sheetLock } from "@backend/app/sheetLock";
import { lastOf, shownPath } from "./shownPath";

export const undoAnswer = (c: Context<AppEnv>, { sheetId, answerId }: UndoAnswer): Promise<SheetPath> =>
  sheetLock(sheetId, async () => {
    const { db, clock, filesDir, session } = c.var;
    const path = await readPath(db, sheetId);
    const last = lastOf(path, session.userId);
    if (last?.id !== answerId)
      throw new ApiError(409, "sheet_moved_on", "That answer can not be undone now.");
    // What was asked to the AI was spent all the same.
    const work = { ...last.before, calls: Math.max(last.before.calls, path.work.calls) };
    auditSummary({ targets: [{ kind: "listQuestion", id: sheetId, name: last.text }] });
    await endStep({ db, clock, filesDir, sheet: path.sheet, work, userId: session.userId }, last.shown);
    return shownPath(await readPath(db, sheetId), { db, now: clock(), userId: session.userId });
  });
