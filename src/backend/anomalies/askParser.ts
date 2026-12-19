// POST /api/anomalies/askParser (CU-03, RF-AN-02, RF-LP-02, ADR-0025 §3): «Pedir el lector nuevo» opens an issue with
// the anonymised sample of the pending sheet; the anomaly stays open and shows «Lector pedido» with the day. Asking
// again («El lector nuevo no la reconoce») opens another. The issue's number is kept: at start, once it is closed
// and the sheet is still not read, lists/onStart comments on it (RF-LP-04).
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { githubIssues, issueTarget } from "@backend/app/githubIssues";
import type { AskParser, ParserAsked } from "@shared/anomalies/types";
import { dayMonth } from "@shared/dates/dayMonth";
import { anonymizeSheet } from "./anonymizeSheet";
import { parserIssue } from "./parserIssue";
import { pendingSheet } from "./pendingSheet";
import { readBook } from "@backend/app/readBook";

export const askParser = async (c: Context<AppEnv>, { id }: AskParser): Promise<ParserAsked> => {
  const { db, filesDir } = c.var;
  const now = c.var.clock();
  const sheet = await pendingSheet(db, id);
  const target = issueTarget(process.env, fetch);
  const bytes = await readFile(join(filesDir, `${sheet.file_hash}.${sheet.file_kind}`));
  const sample = anonymizeSheet(await readBook(bytes, sheet.file_kind));
  const issue = await githubIssues.open(parserIssue(sheet.file_name, sample), target);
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
