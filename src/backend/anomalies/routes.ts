// Anomalías (CU-03, RF-AN-01, RF-AN-02, RF-LP-02): the screen, how many are open (the menu's badge), an anomaly
// resolved or reviewed, a new parser asked for a sheet no parser reads and, without the automatic request, its sample
// (RNF-31). Each opens with any permission that sees (or reviews) some kind; inside, only the kinds of the person's
// (RF-AN-04, ADR-0052 §1). Resolving and asking are audited (ADR-0050): each one-tap way names its own type. A screen's uncaught error comes from anyone signed in (RF-AN-05,
// RF-AN-07) and is no action of theirs: its type is never recorded.
import { Hono } from "hono";
import * as v from "valibot";
import { ApiError } from "@modules/request-guard/server/apiError";
import { allow } from "@backend/app/access";
import { viewerOf } from "@backend/app/anomalies";
import { audit } from "@backend/app/audit";
import type { AppEnv } from "@backend/app/appEnv";
import { openAnomaliesOf } from "@backend/app/openAnomaliesOf";
import { validBody } from "@modules/request-guard/server/validBody";
import { anomalyReviewers } from "@shared/anomalies/anomalyCatalog";
import { anomalySeers } from "@shared/anomalies/anomalySeers";
import { anomaliesQuerySchema, askParserSchema, resolveAnomalySchema } from "@shared/anomalies/schemas";
import { anomaliesScreen } from "./anomaliesScreen";
import { askParser } from "./askParser";
import { parserSample } from "./parserSample";
import { resolveAnomaly } from "./resolveAnomaly";
import { takeScreenError } from "./takeScreenError";

export const routes = new Hono<AppEnv>()
  .get("/anomalies", allow.anyOf(...anomalySeers), async (c) => {
    // S5 SRV-10: the screen sends only its filters and the page it was given.
    const query = v.safeParse(anomaliesQuerySchema, c.req.query());
    if (!query.success) throw new ApiError(400, "invalid_query", "Those filters do not exist.");
    return c.json(
      await anomaliesScreen(c.var.db, { now: c.var.clock(), viewer: viewerOf(c), query: query.output }),
    );
  })
  .get("/open", allow.anyOf(...anomalySeers), async (c) =>
    c.json({ open: await openAnomaliesOf(c.var.db, viewerOf(c)) }),
  )
  .post(
    "/resolve",
    allow.anyOf(...anomalyReviewers),
    audit("anomalies.reviewed", { edits: ["anomaly", "sale", "cash_register"] }),
    async (c) => c.json(await resolveAnomaly(c, await validBody(c, resolveAnomalySchema))),
  )
  .post("/askParser", allow.anyOf(...anomalyReviewers), audit("anomalies.parserAsked"), async (c) =>
    c.json(await askParser(c, await validBody(c, askParserSchema))),
  )
  .post("/screenError", allow.signedIn, audit("anomalies.screenError"), takeScreenError)
  .get("/sample/:id", allow.anyOf(...anomalyReviewers), async (c) =>
    c.json(await parserSample(c, c.req.param("id"))),
  );
