// Reportes (CU-16; ADR-0028, ADR-0039): the screen, with every period and today's numbers.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { viewerOf } from "@backend/app/anomalies";
import type { AppEnv } from "@backend/app/appEnv";
import { reportsScreen } from "./reportsScreen";

export const routes = new Hono<AppEnv>().get("/reports", allow("reports.view"), async (c) =>
  c.json(await reportsScreen(c.var.db, { now: c.var.clock(), viewer: viewerOf(c) })),
);
