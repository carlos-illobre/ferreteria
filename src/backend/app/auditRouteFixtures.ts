// Tests only (ADR-0050 §1, §4): invented routes with audit(...) after their allow, mounted by testApp at
// /api/auditTest (with session) and its public twin (without); auditLogFixtures reads the entries they leave. The
// types and the table are auditDeclarationFixtures', added to Ferrebress's catalogues by the tests that mock them.
import { Hono, type Context } from "hono";
import { requirePermission } from "@modules/access/server/requirePermission";
import { ApiError } from "@modules/request-guard/server/apiError";
import { accessSetup, allow } from "./access";
import type { AppEnv } from "./appEnv";
import { audit, auditSummary } from "./audit";
import type { TestAppOptions } from "./testApp";

const done = (c: Context<AppEnv>): Response => c.json({ done: true });

const saveParam = async (c: Context<AppEnv>): Promise<Response> => {
  const updated_at = c.var.clock().toISOString();
  await c.var.db
    .transaction()
    .execute((trx) =>
      trx.insertInto("param").values({ id: "test.param", value_e4: 5, updated_at }).execute(),
    );
  return done(c);
};

const routes = new Hono<AppEnv>()
  .post("/save", allow("params.edit"), audit("test.saved", { edits: ["param"] }), saveParam)
  .post("/refuse/:status/:code", allow("params.edit"), audit("test.saved"), (c) => {
    throw new ApiError(Number(c.req.param("status")) as 400, c.req.param("code"), "Refused.");
  })
  .post("/pending", allow("params.edit"), audit("test.saved"), (c) => {
    auditSummary({ type: "test.leftPending", counts: { params: 2 } });
    return done(c);
  })
  .post("/anyone", allow.signedIn, audit("test.saved"), done)
  .post("/checked", allow.signedIn, audit("test.saved"), (c) => {
    requirePermission(
      accessSetup,
      { userId: c.var.session.userId, permissions: c.var.permissions },
      "params.edit",
    );
    return done(c);
  })
  .post("/customers", allow("customers.view"), audit("test.saved"), done)
  .post("/power", allow("fixed.giveAdmin"), audit("test.saved"), done);

const publicRoutes = new Hono<AppEnv>().post("/enter", audit("test.saved"), done);

export const auditTestModules: TestAppOptions = {
  routes: { "../auditTest/routes.ts": { routes } },
  publicRoutes: { "../auditTestPublic/publicRoutes.ts": { publicRoutes } },
};

export const post = { method: "POST" };
