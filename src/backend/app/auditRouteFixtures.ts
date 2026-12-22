// Tests only (ADR-0050 §1, §4): invented routes with audit(...) after their allow, mounted by testApp at
// /api/auditTest (with session) and its public twin (without), and the entries they leave, read as the screen would
// (readEntry). The types and the table are auditDeclarationFixtures', mocked in place of Ferrebress's catalogues.
import { Hono, type Context } from "hono";
import type { Kysely } from "kysely";
import { requirePermission } from "@modules/access/server/requirePermission";
import { readEntry } from "@modules/audit/server/readEntry";
import type { AuditEntryDetail } from "@modules/audit/shared/types";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { Database } from "@backend/db/schema";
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

// Every entry written, oldest first, as readEntry opens it.
export const entriesOf = async (db: Kysely<Database>): Promise<AuditEntryDetail[]> => {
  const rows = await db.selectFrom("audit_entry").select("id").orderBy("seq").execute();
  return Promise.all(rows.map(async ({ id }) => (await readEntry(db, id)) as AuditEntryDetail));
};
