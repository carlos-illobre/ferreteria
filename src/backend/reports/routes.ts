// Reportes (CU-16; ADR-0028, ADR-0039): the screen asks for today's numbers with the day, the week and the month, and
// for the year. The first route is both together, for a screen opened before they were apart (ADR-0041 §3).
import { type Context, Hono } from "hono";
import { allow } from "@backend/app/access";
import { viewerOf } from "@backend/app/anomalies";
import type { AppEnv } from "@backend/app/appEnv";
import type { ReportsData, ReportsNow } from "@shared/reports/types";
import { reportsNow, reportsYear } from "./reportsScreen";

const nowOf = (c: Context<AppEnv>): Promise<ReportsNow> =>
  reportsNow(c.var.db, { now: c.var.clock(), viewer: viewerOf(c) });

export const routes = new Hono<AppEnv>()
  .get("/reports", allow("reports.view"), async (c) => {
    const [{ periods, today }, year] = [await nowOf(c), await reportsYear(c.var.db, c.var.clock())];
    return c.json<ReportsData>({ periods: { ...periods, year }, today });
  })
  .get("/now", allow("reports.view"), async (c) => c.json(await nowOf(c)))
  .get("/year", allow("reports.view"), async (c) => c.json(await reportsYear(c.var.db, c.var.clock())));
