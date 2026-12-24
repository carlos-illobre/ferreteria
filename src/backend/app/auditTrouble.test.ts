// S4 SRV-2, SRV-10, SRV-11 and SRV-14 in Ferrebress (ADR-0050 §4, RF-AU-01, RF-AN-04): an entry that cannot be written
// leaves its trace in Anomalías and never makes a sale repeat; and a flood of refusals is cut without hiding
// anything: what changes something is always written, and the rest is counted.
import { afterEach, describe, expect, it, vi } from "vitest";
import { commonIds } from "@backend/db/seed/commonIds";
import { securityLimits } from "@shared/security/securityLimits";
import { entriesOf } from "./auditLogFixtures";
import { postJson } from "./postJson";
import { seededApp } from "./seededApp";
import type { TestApp } from "./testApp";

const { products: ids } = commonIds;

afterEach(() => vi.restoreAllMocks());

const troubleOf = async ({ db }: TestApp) => {
  const rows = await db
    .selectFrom("anomaly")
    .select(["type", "user_id", "occurrences", "data"])
    .where("type", "in", ["auditUnwritten", "auditFlood"])
    .execute();
  return rows.map(({ data, ...row }) => ({ ...row, data: JSON.parse(String(data)) as unknown }));
};

const cancel = (app: TestApp): Promise<Response> => app.request("/api/login/confirm/cancelled", postJson({}));
const save = (app: TestApp, palette: string): Promise<Response> =>
  app.request("/api/settings/preferences", postJson({ isMotionOn: true, palette, colorMode: "light" }));

describe("an entry that cannot be written", () => {
  it("S4 SRV-2: the action answers well, the same key does not repeat it, and Anomalías says who and what", async () => {
    const app = await seededApp();
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const head = await app.db.selectFrom("audit_head").selectAll().executeTakeFirstOrThrow();
    await app.db.deleteFrom("audit_head").execute();
    const body = { productId: ids.wrench, location: "Pasillo 3", minStock: null };
    const place = () =>
      app.request("/api/product/place", postJson(body, { "Idempotency-Key": "the-same-key" }));
    const first = await place();
    expect(first.status).toBe(200);
    await app.db.insertInto("audit_head").values(head).execute();
    const again = await place();
    expect([again.status, await again.text()]).toEqual([200, await first.text()]);
    expect(await entriesOf(app.db)).toEqual([]);
    expect(await troubleOf(app)).toEqual([
      {
        ...{ type: "auditUnwritten", user_id: app.userId, occurrences: 1 },
        data: { requests: [{ where: "POST /api/product/place", times: 1 }] },
      },
    ]);
    expect(logged).toHaveBeenCalledWith(expect.stringContaining(app.userId), expect.any(Error));
  });

  it("S4 SRV-2: with Anomalías broken too, the log keeps who and the answer stays", async () => {
    const app = await seededApp();
    const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await app.db.deleteFrom("audit_head").execute();
    await app.db.schema.dropTable("anomaly").execute();
    expect((await cancel(app)).status).toBe(200);
    expect(logged).toHaveBeenCalledTimes(2);
  });
});

describe("a flood of actions that change nothing", () => {
  it("S4 SRV-10: past the limit of the hour they are counted in Anomalías; what changes something is still written", async () => {
    const app = await seededApp();
    const limit = securityLimits.auditEmptyPerHour;
    for (let n = 0; n < limit + 3; n += 1) await cancel(app);
    await save(app, "no-such-palette");
    await app.request("/api/feedback/state", postJson({ reportId: "nope", state: "done" }));
    await cancel(app);
    expect(await entriesOf(app.db)).toHaveLength(limit);
    expect(await troubleOf(app)).toEqual([
      {
        ...{ type: "auditFlood", user_id: app.userId, occurrences: 5 },
        data: {
          requests: [
            { where: "POST /api/login/confirm/cancelled", times: 4 },
            { where: "POST /api/feedback/state", times: 1 },
          ],
        },
      },
    ]);
    const body = { productId: ids.wrench, location: "Pasillo 3", minStock: null };
    expect((await app.request("/api/product/place", postJson(body))).status).toBe(200);
    expect((await entriesOf(app.db)).at(-1)?.type).toBe("product.placeSaved");
    app.setNow("2026-12-16T16:00:00.000Z");
    await cancel(app);
    expect(await entriesOf(app.db)).toHaveLength(limit + 2);
  });
});

describe("an action that changed nothing", () => {
  it.each([
    ["the activity's settings without any", "/api/audit/keeping", {}],
    ["a place that was already there", "/api/product/place", { productId: ids.wrench }],
  ])("S4 SRV-14: %s leaves no entry", async (_, path, sent) => {
    const app = await seededApp();
    await app.db.updateTable("session").set({ confirmed_until: "2026-12-16T15:05:00.000Z" }).execute();
    const { location, min_stock_milli: min } = await app.db
      .selectFrom("product")
      .select(["location", "min_stock_milli"])
      .where("id", "=", ids.wrench)
      .executeTakeFirstOrThrow();
    const place = { location: location ?? "", minStock: min === null ? null : min / 1000 };
    await app.request(path, postJson(path.endsWith("place") ? { ...sent, ...place } : sent));
    expect(await entriesOf(app.db)).toEqual([]);
  });
});

it("RNF-20 audit.bytesPerMonth, S4 SRV-11: what each entry takes is measured with the hour's metrics", async () => {
  const app = await seededApp();
  await cancel(app);
  app.setNow("2026-12-16T16:00:00.000Z");
  await cancel(app);
  await vi.waitFor(async () => {
    const [hour] = await app.db
      .selectFrom("metric_hour")
      .select(["count", "sum"])
      .where("name", "=", "audit.bytes")
      .execute();
    expect(hour?.count).toBe(1);
    expect(hour?.sum).toBeGreaterThan(100);
  });
});
