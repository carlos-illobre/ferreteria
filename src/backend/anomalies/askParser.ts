// POST /api/anomalies/askParser (CU-03, RF-AN-02, RF-LP-02, ADR-0025 §3): «Pedir el lector nuevo» opens an issue with
// the anonymised sample of the pending sheet; the anomaly stays open and shows «Lector pedido» with the day. Asking
// again («El lector nuevo no la reconoce») opens another. The issue's number is kept: at start, once it is closed
// and the sheet is still not read, lists/onStart comments on it (RF-LP-04).
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { sheetOfAccount } from "@backend/app/sheetOfAccount";
import { businessDay } from "@backend/app/businessDay";
import { githubIssues, issueTarget } from "@backend/app/githubIssues";
import type { AskParser, ParserAsked } from "@shared/anomalies/types";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { pendingSheet } from "./pendingSheet";
import { sheetIssue } from "./sheetIssue";

export const askParser = async (c: Context<AppEnv>, { id }: AskParser): Promise<ParserAsked> => {
  const { db, filesDir } = c.var;
  const now = c.var.clock();
  const sheet = await pendingSheet(c, id);
  const target = await issueTarget({ db, filesDir, env: process.env, clock: c.var.clock }, fetch);
  const issue = await githubIssues.open(
    await sheetOfAccount(c.var.session.userId, () => sheetIssue(filesDir, sheet)),
    target,
  );
  // The sheet's state is not touched: it stays pending, and an import meanwhile is fine.
  await db
    .updateTable("supplier_sheet")
    .set({
      parser_requested_at: now.toISOString(),
      parser_request_state: "waiting",
      parser_issue_number: issue,
    })
    .where("id", "=", sheet.id)
    .execute();
  return { request: { on: dayMonth(businessDay(now)), state: "waiting" } };
};
