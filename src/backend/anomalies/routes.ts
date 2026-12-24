// Anomalías (CU-03, RF-AN-01, RF-AN-02, RF-LP-02): the screen, how many are open (the menu's badge), an anomaly
// resolved or reviewed, a new parser asked for a sheet no parser reads and, without the automatic request, its sample
// (RNF-31). Each opens with any permission that sees (or reviews) some kind; inside, only the kinds of the person's
// (RF-AN-04, ADR-0052 §1). Resolving and asking are audited (ADR-0050): each one-tap way names its own type. A screen's uncaught error comes from anyone signed in (RF-AN-05,
// RF-AN-07) and is no action of theirs: the audit skips it (app/audit.ts).
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import { viewerOf } from "@backend/app/anomalies";
import { audit } from "@backend/app/audit";
import type { AppEnv } from "@backend/app/appEnv";
import { openAnomaliesOf } from "@backend/app/openAnomaliesOf";
import { validBody } from "@modules/request-guard/server/validBody";
import { anomalyReviewers, anomalySeers } from "@shared/anomalies/anomalyCatalog";
import { askParserSchema, resolveAnomalySchema } from "@shared/anomalies/schemas";
import { anomaliesScreen } from "./anomaliesScreen";
import { askParser } from "./askParser";
import { parserSample } from "./parserSample";
import { resolveAnomaly } from "./resolveAnomaly";
import { screenErrorSize, takeScreenError } from "./takeScreenError";

export const routes = new Hono<AppEnv>()
  .get("/anomalies", allow.anyOf(...anomalySeers), async (c) =>
    c.json(await anomaliesScreen(c.var.db, { now: c.var.clock(), viewer: viewerOf(c) })),
  )
  .get("/open", allow.anyOf(...anomalySeers), async (c) =>
    c.json({ open: await openAnomaliesOf(c.var.db, viewerOf(c)) }),
  )
  .post(
    "/resolve",
    allow.anyOf(...anomalyReviewers),
    audit("anomalies.reviewed", { edits: ["anomaly"] }),
    async (c) => c.json(await resolveAnomaly(c, await validBody(c, resolveAnomalySchema))),
  )
  .post("/askParser", allow.anyOf(...anomalyReviewers), audit("anomalies.parserAsked"), async (c) =>
    c.json(await askParser(c, await validBody(c, askParserSchema))),
  )
  .post("/screenError", allow.signedIn, audit("anomalies.screenError"), screenErrorSize, takeScreenError)
  .get("/sample/:id", allow.anyOf(...anomalyReviewers), async (c) =>
    c.json(await parserSample(c, c.req.param("id"))),
  );
