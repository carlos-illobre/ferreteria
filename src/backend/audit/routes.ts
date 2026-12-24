// Actividad (CU-21, RF-AU-18, RF-AU-19, RF-AU-13; ADR-0050 §9): the list with its filters, one entry opened and
// «Revisar el registro», only with «Actividad» (audit.manage), checked here on the server. They only read: no audit,
// so looking at the activity leaves no activity (RF-AU-03). A secret or personal value never reaches them: the record
// keeps only that it changed (ADR-0050 §8).
import { Hono } from "hono";
import * as v from "valibot";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { activityQuerySchema } from "@shared/audit/schemas";
import { activityCheck } from "./activityCheck";
import { activityChoices } from "./activityChoices";
import { activityEntry } from "./activityEntry";
import { activityPage } from "./activityPage";

export const routes = new Hono<AppEnv>()
  .get("/entries", allow("audit.manage"), async (c) => {
    const query = v.safeParse(activityQuerySchema, c.req.query());
    if (!query.success) throw new ApiError(400, "invalid_query", "The filter is not valid.");
    const { choices, ...filter } = query.output;
    const now = c.var.clock();
    const page = await activityPage(c.var.db, filter, now);
    return c.json(choices === undefined ? page : { ...page, choices: await activityChoices(c.var.db, now) });
  })
  .get("/entry/:id", allow("audit.manage"), async (c) => {
    const entry = await activityEntry(c.var.db, c.req.param("id"), c.var.clock());
    if (entry === null) throw new ApiError(404, "entry_not_found", "No entry has that id.");
    return c.json(entry);
  })
  .get("/check", allow("audit.manage"), async (c) => c.json(await activityCheck(c.var.db, c.var.clock())));
