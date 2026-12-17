// Reportes (CU-16; ADR-0028, ADR-0039): the screen, with every period and today's numbers.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { reportsScreen } from "./reportsScreen";

export const routes = new Hono<AppEnv>().get("/reports", async (c) =>
  c.json(await reportsScreen(c.var.db, c.var.clock())),
);
