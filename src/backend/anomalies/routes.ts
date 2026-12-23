// Anomalías (CU-03, RF-AN-01, RF-AN-02, RF-LP-02): the screen, how many are open (the menu's badge), an anomaly
// resolved or reviewed, a new parser asked for a sheet no parser reads and, without the automatic request, its sample
// (RNF-31). Resolving and asking are audited (ADR-0050): each one-tap way names its own type.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { viewerOf } from "@backend/app/anomalies";
import { audit } from "@backend/app/audit";
import type { AppEnv } from "@backend/app/appEnv";
import { openAnomaliesOf } from "@backend/app/openAnomaliesOf";
import { validBody } from "@modules/request-guard/server/validBody";
import { askParserSchema, resolveAnomalySchema } from "@shared/anomalies/schemas";
import { anomaliesScreen } from "./anomaliesScreen";
import { askParser } from "./askParser";
import { parserSample } from "./parserSample";
import { resolveAnomaly } from "./resolveAnomaly";

export const routes = new Hono<AppEnv>()
  .get("/anomalies", allow("anomalies.view"), async (c) =>
    c.json(await anomaliesScreen(c.var.db, { now: c.var.clock(), viewer: viewerOf(c) })),
  )
  .get("/open", allow("anomalies.view"), async (c) => c.json({ open: await openAnomaliesOf(c.var.db) }))
  .post(
    "/resolve",
    allow("anomalies.resolve"),
    audit("anomalies.reviewed", { edits: ["anomaly"] }),
    async (c) => c.json(await resolveAnomaly(c, await validBody(c, resolveAnomalySchema))),
  )
  .post("/askParser", allow("anomalies.resolve"), audit("anomalies.parserAsked"), async (c) =>
    c.json(await askParser(c, await validBody(c, askParserSchema))),
  )
  .get("/sample/:id", allow("anomalies.resolve"), async (c) =>
    c.json(await parserSample(c, c.req.param("id"))),
  );
