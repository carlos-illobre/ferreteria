// When the reading does not come back well (RF-GE-09, ADR-0034 §3 and §5): no answer in 30 s, a failure, an
// answer off the schema; and «Reintentar» never pays twice for the same photo.
import { afterEach, describe, expect, it, vi } from "vitest";
import { storedFailures } from "@backend/app/failuresFixtures";
import { readingTimeoutMs } from "./readDocument";
import { reader } from "./reader";
import { testReading, webpPhoto } from "./testReading";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const paidReadings = async (app: Awaited<ReturnType<typeof testReading>>): Promise<number[]> =>
  (await app.db.selectFrom("ai_reading").select("cost_usd_e6").execute()).map((row) => row.cost_usd_e6);

describe("readDocument", () => {
  it("RF-GE-09 ADR-0034 §5: a retry with the same key gets the first reading without paying again", async () => {
    const app = await testReading();
    const reading = vi.spyOn(reader, "read");
    const first = await app.read(webpPhoto(1), { key: "photo-1" });
    const again = await app.read(webpPhoto(1), { key: "photo-1" });
    expect(await again.json()).toEqual(await first.json());
    expect(reading).toHaveBeenCalledTimes(1);
    expect(await paidReadings(app)).toEqual([1000]);
  });

  it("RF-GE-09: a reading that fails answers 502, keeps no photo and «Reintentar» reads it again", async () => {
    const app = await testReading();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(reader, "read").mockRejectedValueOnce(new Error("provider down"));
    const failed = await app.read(webpPhoto(1), { key: "photo-1" });
    expect([failed.status, ((await failed.json()) as { code: string }).code]).toEqual([
      502,
      "reading_failed",
    ]);
    expect(app.files()).toEqual([]);
    expect(await paidReadings(app)).toEqual([]);
    // RF-AN-05: the failure behind it goes to Anomalías.
    expect(await storedFailures(app)).toMatchObject([
      {
        type: "serverError",
        data: { where: "lectura de documentos: receipt", message: "provider down", status: 502 },
      },
    ]);
    expect((await app.read(webpPhoto(1), { key: "photo-1" })).status).toBe(200);
    expect(await paidReadings(app)).toEqual([1000]);
  });

  it("RF-GE-09: a reading with no answer in 30 s is given up (504) and keeps no photo", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const timeouts: number[] = [];
    // AbortSignal.timeout runs on Node's own timer: the same, on the faked one.
    vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
      timeouts.push(ms);
      const controller = new AbortController();
      setTimeout(() => controller.abort(), ms);
      return controller.signal;
    });
    let started = (): void => undefined;
    const isReading = new Promise<void>((resolve) => (started = resolve));
    vi.spyOn(reader, "read").mockImplementation(() => {
      started();
      return new Promise(() => undefined);
    });
    const app = await testReading();
    const answer = app.read(webpPhoto(1));
    await isReading;
    await vi.advanceTimersByTimeAsync(readingTimeoutMs - 1);
    expect(app.files()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    const response = await answer;
    expect([response.status, ((await response.json()) as { code: string }).code]).toEqual([
      504,
      "reading_timeout",
    ]);
    expect(timeouts).toEqual([30_000]);
    expect(await storedFailures(app)).toEqual([]);
    expect(app.files()).toEqual([]);
    // RNF-23: it may be charged all the same.
    expect(await paidReadings(app)).toEqual([1000]);
  });

  it("ADR-0034 §3: an answer off the document's schema was paid: recorded, its photo deleted, 502", async () => {
    const app = await testReading();
    vi.spyOn(reader, "read").mockResolvedValueOnce({ output: { total: "mucho" }, costUsdE6: 700 });
    const response = await app.read(webpPhoto(1), { kind: "invoice" });
    expect(response.status).toBe(502);
    expect(app.files()).toEqual([]);
    expect(await app.db.selectFrom("ai_reading").select(["file_hash", "cost_usd_e6"]).execute()).toEqual([
      { file_hash: null, cost_usd_e6: 700 },
    ]);
  });
});
