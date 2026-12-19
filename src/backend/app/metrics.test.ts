// The server's measures (ADR-0024 §2 and §4, RNF-20): kept in memory and written to metric_hour with the first
// request of a new hour, never by a timer.
import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";
import type { AppEnv } from "./appEnv";
import { testApp, type TestApp } from "./testApp";

const open = new Hono<AppEnv>().get("/contact", (c) => c.json({ ok: true }));
const probe = new Hono<AppEnv>()
  .get("/screen", (c) => c.json({ ok: true }))
  .post("/import", async (c) => {
    c.var.recordMetric("catalog.bytes", 2_500_000);
    return c.json({ imported: true });
  });
const withProbe = {
  routes: { "../probe/routes.ts": { routes: probe } },
  publicRoutes: { "../open/publicRoutes.ts": { publicRoutes: open } },
};

// The rows of one hour, by name.
const hourRows = async (db: TestApp["db"], hour: string) => {
  const rows = await db.selectFrom("metric_hour").selectAll().where("hour", "=", hour).execute();
  return Object.fromEntries(rows.map((row) => [row.name, row]));
};

// Waits until the ended hour is written.
const written = async (db: TestApp["db"], hour: string): Promise<void> => {
  await vi.waitFor(async () => expect((await hourRows(db, hour))["activity.byHour"]).toBeDefined());
};

describe("server metrics", () => {
  it("ADR-0024 §2: the ended hour is written with the first request of a new hour, not before", async () => {
    const { db, request, setNow } = await testApp(withProbe);
    await request("/api/probe/screen");
    await request("/api/probe/screen");
    // Only the daily task's storage samples so far (the task runs after the answer, ADR-0037).
    await vi.waitFor(async () =>
      expect(Object.keys(await hourRows(db, "2026-12-16T15")).sort()).toEqual([
        "db.growthPerMonth",
        "storage.used",
      ]),
    );
    setNow("2026-12-16T16:05:00.000Z");
    await request("/api/probe/screen");
    await written(db, "2026-12-16T15");
    const rows = await hourRows(db, "2026-12-16T15");
    expect(rows["time.server GET /api/probe/screen"]).toMatchObject({ count: 2 });
    expect(rows["activity.byHour"]).toMatchObject({ count: 2, sum: 2 });
    expect(rows["devices.concurrent"]).toMatchObject({ count: 1, max: 1 });
    expect(rows["server.rssBusy"]?.max).toBeGreaterThan(0);
    expect(rows["server.cpuPerRequest"]).toMatchObject({ count: 1 });
    expect(rows["server.rssIdle"]).toBeUndefined();
  });

  it("RNF-20 server.rssIdle, server.cpuIdle: whole hours without requests are written at the hour before the next one", async () => {
    const { db, request, setNow } = await testApp(withProbe);
    await request("/api/probe/screen");
    setNow("2026-12-16T18:30:00.000Z");
    await request("/api/probe/screen");
    await vi.waitFor(async () =>
      expect(Object.keys(await hourRows(db, "2026-12-16T17"))).toEqual(
        expect.arrayContaining(["server.rssIdle", "server.cpuIdle"]),
      ),
    );
  });

  it("ADR-0024 §4: the device's samples come in X-Metrics; on a phone network the bytes count as cellular data", async () => {
    const { db, request, setNow } = await testApp(withProbe);
    const header = "c=cellular;time.save=320,410;time.search=fast;made.up=5";
    const answer = await request("/api/probe/import", {
      method: "POST",
      body: "{}",
      headers: { "X-Metrics": header, "Content-Length": "2" },
    });
    const answerBytes = (await answer.arrayBuffer()).byteLength;
    // A screen read: no body sent, and its answer is {"ok":true}.
    await request("/api/probe/screen", { headers: { "X-Metrics": "c=cellular;time.screenOpen=150" } });
    await request("/api/probe/screen", { headers: { "X-Metrics": "c=wifi;time.screenOpen=90" } });
    setNow("2026-12-16T16:00:00.000Z");
    await request("/api/probe/screen");
    await written(db, "2026-12-16T15");
    const rows = await hourRows(db, "2026-12-16T15");
    expect(rows["time.save"]).toEqual({
      name: "time.save",
      hour: "2026-12-16T15",
      count: 2,
      sum: 730,
      max: 410,
      buckets: JSON.stringify([...Array<number>(17).fill(0), 1, 1]),
    });
    expect(rows["time.screenOpen"]).toMatchObject({ count: 2, sum: 240 });
    expect(rows["data.cellularPerMonth"]).toMatchObject({ count: 2, sum: 2 + answerBytes + 11 });
    expect(rows["time.search"]).toBeUndefined();
    expect(rows["made.up"]).toBeUndefined();
  });

  it("ADR-0024 §4: without a valid session the device's samples and its data count nothing", async () => {
    const { db, request, setNow } = await testApp(withProbe);
    const headers = { "X-Metrics": "c=cellular;time.save=999999999", Cookie: "" };
    expect((await request("/api/open/contact", { headers })).status).toBe(200);
    expect((await request("/api/probe/screen", { headers })).status).toBe(401);
    setNow("2026-12-16T16:00:00.000Z");
    await request("/api/probe/screen");
    await written(db, "2026-12-16T15");
    const rows = await hourRows(db, "2026-12-16T15");
    expect(rows["time.save"]).toBeUndefined();
    expect(rows["data.cellularPerMonth"]).toBeUndefined();
  });

  it("RNF-20 catalog.bytes: a feature records a sample of the hour in course", async () => {
    const { db, request, setNow } = await testApp(withProbe);
    await request("/api/probe/import", { method: "POST", body: "{}" });
    setNow("2026-12-16T16:00:00.000Z");
    await request("/api/probe/screen");
    await vi.waitFor(async () =>
      expect((await hourRows(db, "2026-12-16T15"))["catalog.bytes"]).toMatchObject({ sum: 2_500_000 }),
    );
  });

  it("RNF-20 devices.concurrent: the sessions active in the same 5 minutes; a request without one counts nothing", async () => {
    const { app, db, request, setNow } = await testApp(withProbe);
    await request("/api/probe/screen");
    await app.request("/api/probe/screen");
    setNow("2026-12-16T15:06:00.000Z");
    await request("/api/probe/screen");
    await request("/api/probe/screen");
    setNow("2026-12-16T16:00:00.000Z");
    await request("/api/probe/screen");
    await vi.waitFor(async () =>
      expect((await hourRows(db, "2026-12-16T15"))["devices.concurrent"]).toMatchObject({ count: 2, max: 1 }),
    );
  });

  it("ADR-0024 §2: a failed write loses the samples, never the answer", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { db, request, setNow } = await testApp(withProbe);
    await request("/api/probe/screen");
    await db.schema.dropTable("metric_hour").execute();
    setNow("2026-12-16T16:00:00.000Z");
    expect((await request("/api/probe/screen")).status).toBe(200);
    await vi.waitFor(() => expect(error).toHaveBeenCalledWith("Metrics not saved:", expect.any(Error)));
    error.mockRestore();
  });
});
