// Actividad (CU-21, RF-AU-18, RF-AU-19, RF-AU-13; ADR-0050 §9): the list with its filters, one entry opened and
// «Revisar el registro», only with «Actividad» (audit.manage), checked here on the server. They only read: no audit,
// so looking at the activity leaves no activity (RF-AU-03). Saving how long it is kept is the one action here. A secret or personal value never reaches them: the record
// keeps only that it changed (ADR-0050 §8).
import { Hono, type Context } from "hono";
import * as v from "valibot";
import { allow } from "@backend/app/access";
import { audit } from "@backend/app/audit";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { noticesOf } from "@backend/app/noticesOf";
import { validBody } from "@modules/request-guard/server/validBody";
import type { ActivityOpening, ActivityPage } from "@shared/audit/types";
import { activityQuerySchema, auditKeepingChangeSchema } from "@shared/audit/schemas";
import { activityCheck } from "./activityCheck";
import { activityChoices } from "./activityChoices";
import { activityEntry } from "./activityEntry";
import { activityPage } from "./activityPage";
import { spanInstants } from "./spanInstants";
import { auditKeepingOf } from "@backend/app/auditKeeping";
import { saveKeeping } from "./saveKeeping";

// RF-AU-15 ADR-0047 §9: the first page, with what the filters offer and the notice of the years lowered.
const openingOf = async (c: Context<AppEnv>, page: ActivityPage): Promise<ActivityOpening> => {
  const { db, permissions } = c.var;
  const now = c.var.clock();
  const notices = await noticesOf(db, { permissions, now, places: ["activity"] });
  return { ...page, choices: await activityChoices(db, now), notices };
};

export const routes = new Hono<AppEnv>()
  .get("/entries", allow("audit.manage"), async (c) => {
    const query = v.safeParse(activityQuerySchema, c.req.query());
    if (!query.success) throw new ApiError(400, "invalid_query", "The filter is not valid.");
    const { choices, span, ...filter } = query.output;
    const now = c.var.clock();
    const page = await activityPage(c.var.db, { ...filter, ...spanInstants(span, now) }, now);
    return c.json(choices === undefined ? page : await openingOf(c, page));
  })
  .get("/entry/:id", allow("audit.manage"), async (c) => {
    const entry = await activityEntry(c.var.db, c.req.param("id"), c.var.clock());
    if (entry === null) throw new ApiError(404, "entry_not_found", "No entry has that id.");
    return c.json(entry);
  })
  .get("/check", allow("audit.manage"), async (c) => c.json(await activityCheck(c.var.db, c.var.clock())))
  // RF-AU-15, RF-AU-16: how long it is kept, read and saved from the same screen; saving is recorded and confirmed.
  .get("/keeping", allow("audit.manage"), async (c) => c.json(await auditKeepingOf(c.var.db, c.var.clock())))
  .post("/keeping", allow("audit.manage"), audit("audit.keepingSaved", { edits: ["param"] }), async (c) =>
    c.json(await saveKeeping(c, await validBody(c, auditKeepingChangeSchema))),
  );
