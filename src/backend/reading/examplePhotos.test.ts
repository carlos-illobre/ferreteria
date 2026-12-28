// The photos of the examples for the AI test (RF-GE-10, ADR-0034 §1, ADR-0047 §3, ADR-0052 §2): served only with
// params.edit (whoever checks them in Administración), out of reach of /api/files and of the daily sweep of unused images; a photo that waited more than
// 7 days to be confirmed goes, a kept one stays.
import { afterEach, describe, expect, it, vi } from "vitest";
import { knownClock } from "@backend/app/sureClockFixtures";
import { holdOnly } from "@backend/app/permissionFixtures";
import { dailyTask } from "@backend/daily/unusedImages";
import { deleteAbandoned } from "./deleteAbandoned";
import { answerOf, noProviderChosen, takePhoto } from "./exampleFixtures";
import { testReading, webpPhoto, type ReadingApp } from "./testReading";

afterEach(() => {
  vi.stubEnv("AI_READER", "invented");
});

const kept = async (app: ReadingApp, seed = 1): Promise<string> => {
  const id = await takePhoto(app, "invoice", seed);
  await app.confirm(id, answerOf("invoice"));
  return id;
};

describe("an example's photo", () => {
  it("RF-GE-10 ADR-0052 §2: it is served only with params.edit, never cached; seeing Anomalías is not enough", async () => {
    noProviderChosen();
    const app = await testReading();
    const id = await kept(app);
    await holdOnly(app, ["invoices.manage", "receive.save", "anomalies.view"]);
    const refused = await app.request(`/api/reading/example/${id}`);
    expect(refused.status).toBe(403);
    await holdOnly(app, ["params.edit"]);
    const served = await app.request(`/api/reading/example/${id}`);
    expect(served.status).toBe(200);
    expect(served.headers.get("Content-Type")).toBe("image/webp");
    expect(served.headers.get("Cache-Control")).toBe("private, no-store");
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(webpPhoto(1));
  });

  it("RF-GE-10: a photo still waiting, or none, is not found; nor through /api/files", async () => {
    noProviderChosen();
    const app = await testReading();
    const waiting = await takePhoto(app, "invoice");
    const id = await kept(app, 2);
    for (const path of [
      `/api/reading/example/${waiting}`,
      "/api/reading/example/00000000-0000-7000-8000-000000000999",
      `/api/files/ai-examples%2F${id}.webp`,
    ])
      expect((await app.request(path)).status).toBe(404);
  });

  it("ADR-0047 §3: only whoever may use the screen that took it discards a photo waiting to be an example", async () => {
    noProviderChosen();
    const app = await testReading();
    const readingId = await takePhoto(app, "invoice");
    const discard = (): Promise<Response> =>
      app.request("/api/reading/discard", { method: "POST", body: JSON.stringify({ readingId }) });
    await holdOnly(app, ["receive.save"]);
    expect((await discard()).status).toBe(403);
    expect(app.examples()).toHaveLength(1);
    await holdOnly(app, ["invoices.manage"]);
    expect((await discard()).status).toBe(200);
    expect(app.examples()).toEqual([]);
  });
});

describe("cleaning up", () => {
  it("RNF-27 RF-GE-10: the daily sweep of unused images leaves the examples", async () => {
    noProviderChosen();
    const app = await testReading();
    const id = await kept(app);
    await knownClock(app.db, "2027-02-01T15:00:00.000Z");
    await dailyTask({
      db: app.db,
      filesDir: app.filesDir,
      clock: () => new Date("2027-02-01T15:00:00.000Z"),
    });
    expect(app.examples()).toEqual([`${id}.webp`]);
  });

  it("RF-GE-07 RF-GE-10: a photo waiting more than 7 days to be confirmed goes; a kept example stays", async () => {
    noProviderChosen();
    const app = await testReading();
    const id = await kept(app, 1);
    const waiting = await takePhoto(app, "invoice", 2);
    await knownClock(app.db, "2026-12-23T14:00:00.000Z");
    await deleteAbandoned(app.db, app.filesDir, new Date("2026-12-23T14:00:00.000Z"));
    expect(app.examples()).toHaveLength(2);
    await knownClock(app.db, "2026-12-23T16:00:00.000Z");
    await deleteAbandoned(app.db, app.filesDir, new Date("2026-12-23T16:00:00.000Z"));
    expect(app.examples()).toEqual([`${id}.webp`]);
    expect(await app.db.selectFrom("ai_example").select("id").where("id", "=", waiting).execute()).toEqual(
      [],
    );
  });
});
