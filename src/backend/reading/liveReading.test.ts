// ADR-0034 §4, §5 and §9, RF-GE-09: a photo seen while it is read, with both providers invented: its stages, each line once whole,
// and the answer of always; and whoever leaves meanwhile.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { claudeText, fakeAi, flashLite, googleText, haiku, type AiAnswer, type FakeAi } from "./aiFixtures";
import type { AiChoice } from "./aiInUse";
import { appWith, attempts, beginning, lineAt, page, see, spent } from "./liveReadingFixtures";
import { inventedDocuments } from "./mocks/inventedDocuments";
import { reader } from "./reader";
import { testReading, webpPhoto } from "./testReading";

const whole = JSON.stringify(page);
let ai: FakeAi;

beforeEach(async () => {
  ai = await fakeAi(googleText(whole));
});
afterEach(() => {
  ai.close();
  vi.restoreAllMocks();
  vi.stubEnv("AI_READER", "invented");
});

describe("seen to its end", () => {
  it.each<[string, AiChoice, AiAnswer]>([
    ["Google", flashLite, googleText(whole)],
    ["Anthropic", haiku, claudeText(whole)],
  ])(
    "ADR-0034 §9: %s: received, looking, each line whole and the answer of always",
    async (_, choice, answer) => {
      const app = await appWith(choice);
      ai.answers(answer);
      const { told, answer: last } = await see(app, { key: "foto-1" });
      expect(told).toEqual([...beginning, lineAt(0), lineAt(1)]);
      expect(last).toMatchObject({ status: 200, body: { document: page, spend: "ok" } });
      expect(await (await app.read(webpPhoto(1), { kind: "notebook", key: "foto-1" })).json()).toEqual(
        last.body,
      );
      expect(ai.asked).toHaveLength(1);
    },
  );

  it("ADR-0034 §4 and §9: each line as the caller shows it, in order; one it cannot show is left out", async () => {
    const app = await appWith(null);
    const lines = ["lenta", "rota", "rápida"].map((written) => ({ ...page.lines[0], written }));
    const written = JSON.stringify({ day: null, lines: [...lines, { written: null }] });
    vi.spyOn(reader, "read").mockImplementation(async (_kind, _image, { onText }) => {
      onText(written);
      return { output: { day: null, lines }, costUsdE6: 1 };
    });
    const { told, answer } = await see(app, { shown: true });
    expect(told.slice(2)).toEqual([
      { stage: "element", element: "lenta", count: 1 },
      { stage: "element", element: "rápida", count: 2 },
    ]);
    expect(answer.status).toBe(200);
  });

  it("ADR-0034 §9: a document without a list tells when it begins to be written, once", async () => {
    const app = await appWith(haiku);
    ai.answers(claudeText(JSON.stringify(inventedDocuments.receipt)));
    expect(await see(app, { kind: "receipt" })).toMatchObject({
      told: [...beginning, { stage: "writing" }],
      answer: { status: 200, body: { document: inventedDocuments.receipt } },
    });
  });

  it("ADR-0034 §9: cut once it had finished, nothing is missing", async () => {
    const app = await appWith(haiku);
    const { events = [] } = claudeText(whole);
    ai.answers({ events: events.slice(0, -1), ends: "cut" });
    expect((await see(app)).answer.status).toBe(200);
    expect(await attempts(app)).toMatchObject([{ outcome: "read", cost_usd_e6: 275 }]);
  });

  it("RF-GE-08 RF-GE-10: refused, or not read, it is answered as always, with nothing to see", async () => {
    const app = await appWith(flashLite);
    await app.db.insertInto("param").values({ id: "aiMax", value_e4: 0, updated_at: "2026-12-01" }).execute();
    const refused = await app.read(webpPhoto(1), { isLive: true });
    expect([refused.status, await refused.json()]).toMatchObject([409, { code: "ai_cap_reached" }]);
    vi.stubEnv("AI_READER", "");
    const waits = await (await testReading()).read(webpPhoto(1), { isLive: true });
    expect(await waits.json()).toMatchObject({ document: null, spend: "notChosen" });
  });
});

it("ADR-0034 §5 and §9: whoever saw it leaves: it is read to its end, and a retry gets it without paying again", async () => {
  const app = await appWith(flashLite);
  const init = { kind: "notebook", key: "foto-1" } as const;
  await (await app.read(webpPhoto(1), { ...init, isLive: true })).body?.cancel();
  await vi.waitFor(async () => {
    const again = await app.read(webpPhoto(1), { ...init, isLive: true });
    expect([again.status, await again.json()]).toMatchObject([200, { document: page }]);
  });
  expect([ai.asked.length, await spent(app)]).toEqual([1, [1075]]);
});
