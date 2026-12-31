// Every way Google, invented, does not read a photo (RF-GE-09, RF-CF-29, ADR-0034 §5): what the person is answered, the attempt
// noted, asking once more when it is saturated, and that neither the key nor what Google says in a refusal stay in an
// answer, a log, an anomaly nor a table.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { storedFailures } from "@backend/app/failuresFixtures";
import { inventedDocuments } from "./mocks/inventedDocuments";
import {
  chooseAi,
  fakeGoogle,
  freeLite,
  googleKey,
  googleRefusal,
  googleText,
  type FakeGoogle,
  type GoogleAnswer,
} from "./googleFixtures";
import { againAfterMs, againWithinMs } from "./readDocument";
import { testReading, webpPhoto, type ReadingApp } from "./testReading";

const whole = JSON.stringify(inventedDocuments.invoice);
const saturated = googleRefusal(503, { status: "UNAVAILABLE" });
let google: FakeGoogle;
let logged: unknown[];

beforeEach(async () => {
  google = await fakeGoogle(googleText(whole));
  logged = [];
  vi.spyOn(console, "error").mockImplementation((...said) => void logged.push(...said));
  // The moment before asking again is not waited for.
  const { setTimeout: later } = globalThis;
  vi.stubGlobal("setTimeout", (run: () => void, ms?: number) => later(run, ms === againAfterMs ? 0 : ms));
});
afterEach(() => {
  google.close();
  vi.restoreAllMocks();
  vi.stubEnv("AI_READER", "invented");
});

const freeApp = async (): Promise<ReadingApp> => {
  const app = await testReading();
  await chooseAi(app, freeLite);
  return app;
};

const readInvoice = (app: ReadingApp): Promise<Response> => app.read(webpPhoto(1), { kind: "invoice" });

const outcomes = async (app: ReadingApp) =>
  (await app.db.selectFrom("ai_attempt").selectAll().orderBy("is_automatic").execute()).map(
    ({ outcome, is_automatic }) => [outcome, is_automatic],
  );

// Every row of every table, what was logged and what was answered.
const everythingKept = async (app: ReadingApp, answer: string): Promise<string> => {
  const tables = await app.db.introspection.getTables();
  const rows = await Promise.all(
    tables.map(({ name }) =>
      app.db
        .selectFrom(name as "ai_attempt")
        .selectAll()
        .execute(),
    ),
  );
  const said = logged.map((one) => (one instanceof Error ? String(one.stack) : JSON.stringify(one)));
  return [answer, JSON.stringify(rows), ...said].join("\n");
};

const dayQuota = {
  details: [
    { "@type": "type.googleapis.com/google.rpc.Help" },
    { violations: [{ quotaId: "GenerateRequestsPerDayPerProjectPerModel-FreeTier" }] },
  ],
};
const blockedHalfway = {
  body: { candidates: [{ finishReason: "SAFETY" }], usageMetadata: { promptTokenCount: 9 } },
};

it.each<[string, GoogleAnswer, string, number]>([
  ["503, too much demand", saturated, "saturated", 2],
  ["429 without saying of what", googleRefusal(429), "saturated", 2],
  ["429 of the day's limit", googleRefusal(429, dayQuota), "planLimit", 1],
  ["429 quota_exceeded", googleRefusal(429, { code: "quota_exceeded" }), "planLimit", 1],
  ["429 without a body", { status: 429, body: "<html>" }, "saturated", 2],
  ["401, a key it does not take", googleRefusal(401), "error", 1],
  ["500", googleRefusal(500), "error", 1],
  ["broken JSON", googleText('{"supplier": "Prov'), "unreadable", 1],
  ["an answer cut", googleText(whole, "MAX_TOKENS"), "unreadable", 1],
  ["blocked content", { body: { promptFeedback: { blockReason: "SAFETY" } } }, "unreadable", 1],
  ["blocked halfway", blockedHalfway, "unreadable", 1],
  ["no text", { body: { candidates: [{ finishReason: "STOP" }] } }, "unreadable", 1],
  ["not Google's answer", { body: "<html>" }, "unreadable", 1],
])(
  "RF-GE-09 RF-CF-29: %s: 502, no photo kept, noted, and nothing leaks",
  async (...[, answer, outcome, tries]) => {
    const app = await freeApp();
    google.answers(answer);
    const response = await readInvoice(app);
    const text = await response.text();
    expect(response.status).toBe(502);
    expect(JSON.parse(text)).toEqual({ code: "reading_failed", message: "The photo could not be read." });
    expect([app.files(), google.asked.length]).toEqual([[], tries]);
    expect(await outcomes(app)).toEqual(Array.from({ length: tries }, (_try, at) => [outcome, at]));
    // RF-AN-05: only what nobody expects goes to Anomalías.
    expect(await storedFailures(app)).toHaveLength(outcome === "error" ? 1 : 0);
    const kept = await everythingKept(app, text);
    expect(kept).not.toContain(googleKey);
    expect(kept).not.toContain("Something about");
  },
);

it("ADR-0034 §5 RF-CF-29: saturated for a moment, it is asked once more by itself: read, and the cut counts", async () => {
  const app = await freeApp();
  google.answers(saturated, googleText(whole));
  expect(await (await readInvoice(app)).json()).toMatchObject({ document: inventedDocuments.invoice });
  expect(await outcomes(app)).toEqual([
    ["saturated", 0],
    ["read", 1],
  ]);
});

it("ADR-0034 §5: saturated after half of the wait, the person decides", async () => {
  const app = await freeApp();
  google.answers(saturated);
  let now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => (now += againWithinMs + 1));
  expect((await readInvoice(app)).status).toBe(502);
  expect(google.asked).toHaveLength(1);
});

it("RF-GE-09: no answer in time is 504, noted, and no error of Anomalías", async () => {
  const app = await freeApp();
  google.answers({ isSilent: true });
  const timeouts = vi.spyOn(AbortSignal, "timeout").mockImplementation(() => {
    const wait = new AbortController();
    setTimeout(() => wait.abort(), 50);
    return wait.signal;
  });
  expect((await readInvoice(app)).status).toBe(504);
  expect(timeouts).toHaveBeenCalledWith(30_000);
  expect([await outcomes(app), await storedFailures(app)]).toEqual([[["timeout", 0]], []]);
});

it("RNF-31: with no way to reach Google it is not read, and the failure is told in our own words", async () => {
  const app = await freeApp();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError(`Invalid value ${googleKey}`)));
  const response = await readInvoice(app);
  expect(response.status).toBe(502);
  expect(await storedFailures(app)).toMatchObject([{ data: { message: "Google could not be asked." } }]);
  expect(await everythingKept(app, await response.text())).not.toContain(googleKey);
});
