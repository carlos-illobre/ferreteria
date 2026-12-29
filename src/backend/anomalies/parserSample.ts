// GET /api/anomalies/sample/:id (CU-03, RF-LP-02, RNF-31, ADR-0025 §3): without the automatic request (no token, or
// GitHub not answering), the same text the issue would carry, anonymised sample and contract, to download and hand
// to whoever writes the parser. Nothing is saved: the sheet stays pending and the anomaly as it was.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { sheetOfAccount } from "@backend/app/sheetOfAccount";
import type { ParserSample } from "@shared/anomalies/types";
import { pendingSheet } from "./pendingSheet";
import { sheetIssue } from "./sheetIssue";

export const parserSample = async (c: Context<AppEnv>, id: string): Promise<ParserSample> => {
  const sheet = await pendingSheet(c, id);
  const issue = await sheetOfAccount(c.var.session.userId, () => sheetIssue(c.var.filesDir, sheet));
  return { text: issue.body };
};
