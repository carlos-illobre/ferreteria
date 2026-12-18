// Anomalías (CU-03, RF-AN-01, RF-AN-02, RF-LP-02): the screen, how many are open (the menu's badge), an anomaly
// resolved or reviewed, and a new parser asked for a sheet no parser reads.
import { Hono } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { openAnomaliesOf } from "@backend/app/openAnomaliesOf";
import { validBody } from "@backend/app/validBody";
import { askParserSchema, resolveAnomalySchema } from "@shared/anomalies/schemas";
import { anomaliesScreen } from "./anomaliesScreen";
import { askParser } from "./askParser";
import { resolveAnomaly } from "./resolveAnomaly";

export const routes = new Hono<AppEnv>()
  .get("/anomalies", async (c) => c.json(await anomaliesScreen(c.var.db, c.var.clock())))
  .get("/open", async (c) => c.json({ open: await openAnomaliesOf(c.var.db) }))
  .post("/resolve", async (c) => c.json(await resolveAnomaly(c, await validBody(c, resolveAnomalySchema))))
  .post("/askParser", async (c) => c.json(await askParser(c, await validBody(c, askParserSchema))));
