// RNF-23, ADR-0034 §6: the month's cap is never passed: each paid reading sets aside the most it may cost before asking; the
// answer settles it, no answer in time leaves it spent, and with a free account nothing is. And the refusals «Reintentar» gets
// past (RF-GE-08), and what a reading under way says once its key is deleted.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import { inventedDocuments } from "./mocks/inventedDocuments";
import { chooseAi, fakeAi, freeLite, googleText, paidLite, type AiAnswer, type FakeAi } from "./aiFixtures";
import type { AiChoice } from "./aiInUse";
import { gemini } from "./gemini";
import { reader, type ReaderAnswer } from "./reader";
import { testReading, webpPhoto, type ReadingApp } from "./testReading";

let google: FakeAi;
beforeEach(async () => {
  google = await fakeAi(googleText(JSON.stringify(inventedDocuments.receipt)));
});
afterEach(() => {
  google.close();
  vi.restoreAllMocks();
  vi.stubEnv("AI_READER", "invented");
});

// In ten-thousandths of a dollar: 1 is 100 millionths.
const capped = async (valueE4: number, choice?: AiChoice): Promise<ReadingApp> => {
  const app = await testReading();
  if (choice) await chooseAi(app, choice);
  await setCap(app, valueE4);
  return app;
};
const setCap = async ({ db }: ReadingApp, value_e4: number): Promise<void> => {
  await db.deleteFrom("param").where("id", "=", "aiMax").execute();
  await db.insertInto("param").values({ id: "aiMax", value_e4, updated_at: "2026-12-01" }).execute();
};

const spent = async ({ db }: ReadingApp): Promise<number[]> =>
  (await db.selectFrom("ai_reading").select("cost_usd_e6").execute()).map((row) => row.cost_usd_e6);

const statusesOf = async (app: ReadingApp, times: number): Promise<number[]> => {
  const photos = Array.from({ length: times }, (_, seed) => app.read(webpPhoto(seed + 1)));
  return (await Promise.all(photos)).map(({ status }) => status).sort();
};

const silent: AiAnswer = { isSilent: true };
const giveUpSoon = (): void => {
  vi.spyOn(AbortSignal, "timeout").mockImplementation(() => {
    const wait = new AbortController();
    setTimeout(() => wait.abort(), 50);
    return wait.signal;
  });
};

describe("the month's cap", () => {
  it("RNF-23: of six photos at once, only those that fit under the cap are read", async () => {
    // The invented reader costs 1000 millionths: three fit in 3000.
    const app = await capped(30);
    expect(await statusesOf(app, 6)).toEqual([200, 200, 200, 409, 409, 409]);
    expect(await spent(app)).toEqual([1000, 1000, 1000]);
  });

  it("RNF-23: a photo that could pass the cap is not asked for", async () => {
    // At most 8000 tokens in at US$ 0,30 a million and 8192 out at US$ 2,50: 22.880 millionths.
    const app = await capped(228, paidLite);
    expect((await app.read(webpPhoto(1))).status).toBe(409);
    expect([google.asked.length, await spent(app)]).toEqual([0, []]);
    await setCap(app, 229);
    expect((await app.read(webpPhoto(1))).status).toBe(200);
    expect(await spent(app)).toEqual([1075]);
  });

  it("RNF-23: no answer in time leaves the most it may have cost spent, in its attempt too", async () => {
    const app = await capped(400, paidLite);
    google.answers(silent);
    giveUpSoon();
    expect((await app.read(webpPhoto(1))).status).toBe(504);
    expect([await spent(app), app.files()]).toEqual([[22_880], []]);
    const attempt = await app.db.selectFrom("ai_attempt").select(["outcome", "cost_usd_e6"]).execute();
    expect(attempt).toEqual([{ outcome: "timeout", cost_usd_e6: 22_880 }]);
    // 17.120 are left of 40.000.
    expect((await app.read(webpPhoto(2))).status).toBe(409);
  });

  it("RNF-23: a failure the provider told of costs nothing and leaves nothing set aside", async () => {
    const app = await capped(10);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(reader, "read").mockRejectedValueOnce(new Error("provider down"));
    expect((await app.read(webpPhoto(1))).status).toBe(502);
    expect(await spent(app)).toEqual([]);
    expect((await app.read(webpPhoto(1))).status).toBe(200);
  });

  it("RNF-23: with a free account nothing is set aside nor spent, also without an answer", async () => {
    const app = await capped(1, freeLite);
    expect(await statusesOf(app, 4)).toEqual([200, 200, 200, 200]);
    google.answers(silent);
    giveUpSoon();
    expect((await app.read(webpPhoto(9))).status).toBe(504);
    expect(await spent(app)).toEqual([0, 0, 0, 0]);
  });

  it("RF-GE-08: a reading under way does not bring the 80 % notice forward", async () => {
    const app = await capped(20);
    let finish: (answer: ReaderAnswer) => void = () => undefined;
    const isAsked = new Promise<void>((asked) => {
      vi.spyOn(reader, "read").mockImplementationOnce(() => {
        asked();
        return new Promise((resolve) => (finish = resolve));
      });
    });
    const slow = app.read(webpPhoto(1));
    await isAsked;
    expect(await (await app.read(webpPhoto(2))).json()).toMatchObject({ spend: "ok" });
    finish({ output: inventedDocuments.receipt, costUsdE6: 1000 });
    expect(await (await slow).json()).toMatchObject({ spend: "over" });
  });
});

it("RF-GE-08: «Reintentar» with the same photo reads it once the cap is raised", async () => {
  const app = await capped(0);
  const init = { key: "foto-1" };
  expect((await app.read(webpPhoto(1), init)).status).toBe(409);
  await setCap(app, 100);
  expect((await app.read(webpPhoto(1), init)).status).toBe(200);
});

it("RF-GE-10: a photo read says so, though its key was deleted meanwhile", async () => {
  const app = await capped(1000, freeLite);
  vi.spyOn(gemini, "reader").mockImplementationOnce(() => ({
    read: async () => {
      await writeSecret(secretsDirOf(app.filesDir), "photo-gemini-key", "");
      return { output: inventedDocuments.receipt, costUsdE6: 0 };
    },
  }));
  const answer = await (await app.read(webpPhoto(1))).json();
  expect(answer).toMatchObject({ document: inventedDocuments.receipt, spend: "ok" });
  // The next one finds no key.
  expect(await (await app.read(webpPhoto(2))).json()).toMatchObject({ document: null, spend: "notChosen" });
});
