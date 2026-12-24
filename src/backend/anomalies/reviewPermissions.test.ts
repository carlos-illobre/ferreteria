// RF-AN-04, RF-US-29 (ADR-0052 §1): reviewing an anomaly and its one-tap fixes ask for its kind's permission: one the
// person does not see does not exist for them, one they only see is refused and an exclusive one asks to confirm.
import { describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { postJson } from "@backend/app/postJson";
import { holdOnlySuperAdmin } from "@backend/app/roleFixtures";
import type { TestApp } from "@backend/app/testApp";
import { addPendingSheet } from "./anomaliesFixtures";
import { world } from "./anomalyPermissionsFixtures";

vi.mock(import("@shared/anomalies/anomalyCatalog"), async (original) =>
  (await import("./genericKindsFixtures")).withGenericKinds(await original()),
);
vi.mock(import("./anomalyLooks"), async (original) =>
  (await import("./genericKindsFixtures")).withGenericLooks(await original()),
);

const errors = "anomalies.errors";

const review = async (app: TestApp, id: string, comment = "Listo"): Promise<[number, string | undefined]> => {
  const response = await app.request("/api/anomalies/resolve", postJson({ id, way: "main", comment }));
  return [response.status, ((await response.json()) as { code?: string }).code];
};
const confirmSession = (app: TestApp): Promise<unknown> =>
  app.db
    .updateTable("session")
    .set({ confirmed_until: "2026-12-16T15:05:00.000Z", confirmed_with: "google" })
    .execute();
const reviewedIds = async ({ db }: TestApp): Promise<string[]> =>
  (await db.selectFrom("anomaly").select("id").where("reviewed_at", "is not", null).execute()).map(
    ({ id }) => id,
  );

describe("RF-AN-04: reviewing and the one-tap fixes", () => {
  it("RF-AN-04: one of a kind the person does not see answers as one that does not exist, and stays open", async () => {
    const { app, business, suspicious } = await world();
    const { anomalyId } = await addPendingSheet(app);
    await holdOnly(app, [errors]);
    const answer = async (path: string, init?: RequestInit): Promise<[number, string]> => {
      const response = await app.request(path, init);
      return [response.status, await response.text()];
    };
    const resolving = (id: string) =>
      answer("/api/anomalies/resolve", postJson({ id, way: "main", comment: "Listo" }));
    const missing = await resolving("no-such-id");
    expect(missing).toEqual([404, expect.stringContaining("anomaly_not_found")]);
    expect([await resolving(business), await resolving(suspicious)]).toEqual([missing, missing]);
    const asking = (id: string) => answer("/api/anomalies/askParser", postJson({ id }));
    expect(await asking(anomalyId)).toEqual(await asking("no-such-id"));
    const sample = (id: string) => answer(`/api/anomalies/sample/${id}`);
    expect(await sample(anomalyId)).toEqual(await sample("no-such-id"));
    expect((await sample(anomalyId))[0]).toBe(404);
    expect(await reviewedIds(app)).toEqual([]);
  });

  it("RF-AN-04: one they see without its permission to review is 403, before looking at what was sent", async () => {
    const { app, business, error } = await world();
    const { anomalyId } = await addPendingSheet(app);
    await holdOnly(app, ["anomalies.view", errors]);
    expect(await review(app, business, "")).toEqual([403, "no_permission"]);
    expect((await app.request("/api/anomalies/askParser", postJson({ id: anomalyId }))).status).toBe(403);
    expect((await app.request(`/api/anomalies/sample/${anomalyId}`)).status).toBe(403);
    expect(await review(app, error, "")).toEqual([400, "comment_required"]);
    expect(await review(app, error)).toEqual([200, undefined]);
    expect(await reviewedIds(app)).toEqual([error]);
  });

  it("RF-US-29: an exclusive kind asks to confirm who acts, whatever else the person holds; then it is reviewed", async () => {
    const { app, business, suspicious } = await world();
    expect(await review(app, suspicious)).toEqual([403, "confirm_needed"]);
    expect(await review(app, business)).toEqual([200, undefined]);
    await holdOnlySuperAdmin(app);
    expect(await review(app, suspicious)).toEqual([403, "confirm_needed"]);
    expect(await reviewedIds(app)).toEqual([business]);
    await confirmSession(app);
    expect(await review(app, suspicious)).toEqual([200, undefined]);
  });

  it("RF-US-29: confirming does not make visible a kind the person does not hold", async () => {
    const { app, suspicious } = await world();
    await holdOnly(app, ["anomalies.view", "anomalies.resolve"]);
    expect(await review(app, suspicious)).toEqual([404, "anomaly_not_found"]);
    await confirmSession(app);
    expect(await review(app, suspicious)).toEqual([404, "anomaly_not_found"]);
  });
});
