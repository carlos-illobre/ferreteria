// RNF-30, ADR-0034 §6: how many photos one account may have read in an hour, of each document, and how many times it may have a key
// tested: past it 429, nothing asked; and the same photo is read by «Reintentar» in the next hour.
import { afterEach, expect, it, vi } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp } from "@backend/app/testApp";
import { idempotencyKeyHeader } from "@modules/request-guard/shared/protocol";
import { securityLimits } from "@shared/security/securityLimits";
import { aiKeyMadeUp, fakeAi, flashLite, googleRefusal, haiku } from "./aiFixtures";
import { reader } from "./reader";
import { readerRoutes } from "./readerRoutes";
import { webpPhoto } from "./testReading";

const { photoReadingsPerAccountHour, keyTestsPerAccountHour } = securityLimits;

afterEach(() => {
  vi.restoreAllMocks();
});

it.each(Object.values(readerRoutes).map((route) => route.replace("POST ", "")))(
  "RNF-30: %s: its photos an hour, then 429 until the next one",
  { timeout: 30_000 },
  async (path) => {
    const app = await testApp();
    const reading = vi.spyOn(reader, "read");
    const send = async (key: string): Promise<number> => {
      const headers = { "Content-Type": "image/webp", [idempotencyKeyHeader]: key };
      return (await app.request(path, { method: "POST", body: webpPhoto(1), headers })).status;
    };
    const statuses = new Set<number>();
    for (let n = 0; n < photoReadingsPerAccountHour; n += 1) statuses.add(await send(`foto-${n}`));
    expect(statuses).toEqual(new Set([200]));
    expect(await send("otra")).toBe(429);
    expect(reading).toHaveBeenCalledTimes(photoReadingsPerAccountHour);
    app.setNow("2026-12-16T16:00:00.000Z");
    expect(await send("otra")).toBe(200);
  },
);

it("RNF-30: the tests of a key, by loading it or changing its model, have their own, far fewer", async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const google = await fakeAi(googleRefusal(429));
  const app = await testApp();
  await confirmedNow(app);
  const times = async (path: string, body: object): Promise<number[]> => {
    const statuses: number[] = [];
    for (let n = 0; n <= keyTestsPerAccountHour; n += 1)
      statuses.push((await app.request(path, postJson(body))).status);
    return statuses;
  };
  const allButLast = [...Array.from({ length: keyTestsPerAccountHour }, () => 200), 429];
  const key = { secret: "photoGeminiKey", value: aiKeyMadeUp };
  expect(await times("/api/secrets/save", key)).toEqual(allButLast);
  expect(google.asked).toHaveLength(keyTestsPerAccountHour);
  const models = await times("/api/secrets/model", flashLite);
  expect(models).toEqual(allButLast);
  expect((await app.request("/api/secrets/model", postJson(haiku))).status).toBe(429);
  google.close();
});
