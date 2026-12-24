// POST /api/anomalies/resolve against the real server (CU-03, RF-AN-02; ADR-0028 §6). Its one-tap ways that change
// something: linkProvisional.test.ts, discardSheet.test.ts.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { addAnomaly, ids } from "./anomaliesFixtures";

const resolve = (app: TestApp, body: unknown, headers: Record<string, string> = {}): Promise<Response> =>
  app.request("/api/anomalies/resolve", postJson(body, headers));
const reviewOf = ({ db }: TestApp, id: string) =>
  db
    .selectFrom("anomaly")
    .select(["reviewed_at", "reviewed_by", "review_comment"])
    .where("id", "=", id)
    .executeTakeFirstOrThrow();
const counted = { productId: ids.contactCement, stockMilli: 9000, countedMilli: 7000 };

describe("resolving an anomaly", () => {
  it("RF-AN-02: a one-tap way without a comment writes the way chosen", async () => {
    const app = await seededApp();
    const id = await addAnomaly(app, { type: "countDifference", subject: "Cemento", data: counted });
    const response = await resolve(app, { id, way: "main", comment: "  " });
    expect(await response.json()).toEqual({ id });
    expect(await reviewOf(app, id)).toEqual({
      reviewed_at: "2026-12-16T15:00:00.000Z",
      reviewed_by: app.userId,
      review_comment: "Quedarse con lo contado",
    });
  });

  it("RF-AN-02: the other way, with a comment, keeps the comment", async () => {
    const app = await seededApp();
    const id = await addAnomaly(app, { type: "countDifference", subject: "Cemento", data: counted });
    await resolve(app, { id, way: "other", comment: "Mañana lo cuento" });
    expect((await reviewOf(app, id)).review_comment).toBe("Mañana lo cuento");
  });

  it("RF-AN-02: «Marcar revisada» needs the comment", async () => {
    const app = await seededApp();
    const data = { day: "2026-12-16", expectedCents: 100000, countedCents: 98000 };
    const id = await addAnomaly(app, { type: "cashDifference", subject: "Venta", data });
    const response = await resolve(app, { id, way: "main", comment: "" });
    expect([response.status, await response.json()]).toEqual([
      400,
      { code: "comment_required", message: "Marking it reviewed needs a comment." },
    ]);
    await resolve(app, { id, way: "main", comment: "Era de ayer" });
    expect((await reviewOf(app, id)).review_comment).toBe("Era de ayer");
  });

  it("CU-03: one reviewed or closed meanwhile answers 409; one that does not exist, 404; bad data, 400", async () => {
    const app = await seededApp();
    const id = await addAnomaly(app, { type: "countDifference", subject: "Cemento", data: counted });
    await resolve(app, { id, way: "main", comment: "" });
    const statuses = await Promise.all(
      [
        { id, way: "other", comment: "" },
        { id: "nope", way: "main", comment: "" },
        { id, way: "later", comment: "" },
        { id, way: "main", comment: "x".repeat(501) },
      ].map(async (body) => (await resolve(app, body)).status),
    );
    expect(statuses).toEqual([409, 404, 400, 400]);
  });

  it("CU-03: an anomaly stored without data is resolved as any other", async () => {
    const app = await seededApp();
    const id = await addAnomaly(app, { type: "countDifference", subject: "Cemento", data: counted });
    await app.db.updateTable("anomaly").set({ data: null }).execute();
    expect((await resolve(app, { id, way: "main", comment: "" })).status).toBe(200);
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, it answers the same", async () => {
    const app = await seededApp();
    const id = await addAnomaly(app, { type: "countDifference", subject: "Cemento", data: counted });
    const key = { "Idempotency-Key": "resolve-once" };
    const first = await resolve(app, { id, way: "main", comment: "" }, key);
    const again = await resolve(app, { id, way: "main", comment: "" }, key);
    expect([first.status, again.status, await again.json()]).toEqual([200, 200, { id }]);
  });
});
