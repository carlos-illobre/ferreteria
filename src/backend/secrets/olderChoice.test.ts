// ADR-0034 §1, §6 and §8: an installation from when the kind of account was chosen with the model goes on with nothing to choose
// again: its model and its key work, its attempts count together, those at 0 stay so, and what it reads from now on is
// counted at the paid price, under the cap.
import { afterEach, expect, it, vi } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { postJson } from "@backend/app/postJson";
import { inventedDocuments } from "@backend/reading/mocks/inventedDocuments";
import { chooseAi, fakeAi, flashLite, googleText, type FakeAi } from "@backend/reading/aiFixtures";
import { testReading, webpPhoto, type ReadingApp } from "@backend/reading/testReading";
import type { SecretsData } from "@shared/secrets/types";

const at = "2026-12-15T15:00:00.000Z";
let google: FakeAi;

afterEach(() => {
  google.close();
  vi.stubEnv("AI_READER", "invented");
});

// As v0.565 left it: the setting of the kind of account, and an attempt of each kind.
const olderApp = async (plan: "free" | "paid"): Promise<ReadingApp> => {
  google = await fakeAi(googleText(JSON.stringify(inventedDocuments.receipt)));
  const app = await testReading();
  await chooseAi(app, flashLite);
  await confirmedNow(app);
  const setting = { id: "photoAiPlan" as "photoAiModel", value: plan, updated_at: at };
  await app.db.insertInto("public_setting").values(setting).execute();
  await app.db
    .insertInto("ai_attempt")
    .values(
      (["free", "paid"] as const).map((kind) => ({
        ...{ id: kind, photo_key: kind, provider: "google", ...flashLite, plan: kind },
        ...{ kind: "receipt" as const, outcome: "read" as const, is_automatic: 0 as const, duration_ms: 1 },
        ...{ input_tokens: 1500, output_tokens: 250, cost_usd_e6: kind === "free" ? 0 : 1075 },
        ...{ ended: null, created_at: at },
      })),
    )
    .execute();
  return app;
};

const screen = async (app: ReadingApp): Promise<SecretsData> =>
  (await app.request("/api/secrets/secrets")).json() as Promise<SecretsData>;

it.each(["free", "paid"] as const)("ADR-0034 §1: chosen with a %s account, it goes on", async (plan) => {
  const app = await olderApp(plan);
  expect((await screen(app)).ai).toMatchObject({ ...flashLite, figures: { month: { attempts: 2 } } });
  const read = await app.read(webpPhoto(1));
  expect(await read.json()).toMatchObject({ document: inventedDocuments.receipt, spend: "ok" });
  const costs = await app.db.selectFrom("ai_attempt").select("cost_usd_e6").orderBy("created_at").execute();
  expect(costs.map((row) => row.cost_usd_e6).sort()).toEqual([0, 1075, 1075]);
  await app.db.insertInto("param").values({ id: "aiMax", value_e4: 1, updated_at: at }).execute();
  expect((await app.read(webpPhoto(2))).status).toBe(409);
  // A page still open from before sends the kind of account too.
  const sent = { model: "gemini-3.8-flash", plan };
  expect((await app.request("/api/secrets/model", postJson(sent))).status).toBe(200);
  expect((await screen(app)).ai?.model).toBe("gemini-3.8-flash");
});
