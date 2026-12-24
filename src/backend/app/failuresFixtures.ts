// Tests only (ADR-0046, RF-AN-05, RF-AU-11): invented routes that fail or refuse, mounted by testApp at
// /api/failTest, and what is stored of the errors and the suspicious requests they open.
import { Hono } from "hono";
import * as v from "valibot";
import { ApiError } from "@modules/request-guard/server/apiError";
import { validBody } from "@modules/request-guard/server/validBody";
import { AccessError } from "@modules/access/server/accessError";
import { allow } from "./access";
import type { AppEnv } from "./appEnv";
import { audit } from "./audit";
import type { TestApp, TestAppOptions } from "./testApp";

// What a request may bring and an error may repeat.
export const secret = "clave-inventada-7f3a9c";

const routes = new Hono<AppEnv>()
  .post("/charge/:id", allow.signedIn, async (c) => {
    const { customer } = await c.req.json<{ customer: string }>();
    throw new TypeError(`No customer "${customer}" of usuario1@ejemplo.com, tel. 11 4567-8901`);
  })
  // It rolls back what it wrote, and it changes anomalies by hand, as «Marcar revisada» does.
  .post("/undone", allow.signedIn, audit("anomalies.reviewed", { edits: ["anomaly"] }), (c) =>
    c.var.db.transaction().execute(async (trx) => {
      await trx.deleteFrom("user_role").execute();
      throw new Error("disk full");
    }),
  )
  .post("/refuse/:status/:code", allow.signedIn, (c) => {
    const status = Number(c.req.param("status")) as 403;
    const code = c.req.param("code");
    if (status === 403) throw new AccessError(status, { code, message: "Refused." });
    throw new ApiError(status, code, "Refused.");
  })
  .post("/body", allow.signedIn, async (c) => c.json(await validBody(c, v.object({ name: v.string() }))));

const publicRoutes = new Hono<AppEnv>().post("/enter", () => {
  throw new ApiError(400, "invalid_body", "Refused.");
});

export const failTestModules: TestAppOptions = {
  routes: { "../failTest/routes.ts": { routes } },
  publicRoutes: { "../failTestPublic/publicRoutes.ts": { publicRoutes } },
};

export interface StoredFailure {
  type: string;
  user_id: string | null;
  occurrences: number | null;
  data: { where?: string; name?: string; message?: string; status?: number; requests?: unknown };
}

// The errors and suspicious requests stored, in the order they were opened.
export const storedFailures = async ({ db }: Pick<TestApp, "db">): Promise<StoredFailure[]> => {
  const rows = await db
    .selectFrom("anomaly")
    .select(["type", "user_id", "occurrences", "data"])
    .where("type", "in", ["serverError", "suspiciousRequest"])
    .orderBy("id")
    .execute();
  return rows.map(({ data, ...row }) => ({
    ...row,
    data: JSON.parse(String(data)) as StoredFailure["data"],
  }));
};
