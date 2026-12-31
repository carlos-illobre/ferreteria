// ADR-0034 §5, §6 and §9, RF-GE-09, RF-CF-29, RNF-23: every way a photo seen while it is read stops halfway, with both providers
// invented: what is said, noted and spent; and how long it is waited for.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { storedFailures } from "@backend/app/failuresFixtures";
import {
  aiKeyMadeUp,
  claudePieces,
  claudeText,
  fakeAi,
  flashLite,
  googlePiece,
  googleText,
  haiku,
  inPieces,
  shortWaits,
  type AiAnswer,
  type FakeAi,
} from "./aiFixtures";
import type { AiChoice } from "./aiInUse";
import { appWith, attempts, beginning, lineAt, see, spent } from "./liveReadingFixtures";
import { inventedDocuments } from "./mocks/inventedDocuments";
import { againAfterMs } from "./readDocument";
import { reader, type ReadingFollow } from "./reader";
import { readingWaits } from "./readingWaits";
import { webpPhoto } from "./testReading";

const page = inventedDocuments.notebook;
const whole = JSON.stringify(page);
// Up to the middle of the second line.
const half = whole.slice(0, whole.indexOf("Lija 120") + 4);
const mostOf = { google: 22_880, anthropic: 4896 };
let ai: FakeAi;
const logged = vi.fn();

beforeEach(async () => {
  ai = await fakeAi(googleText(whole));
  vi.spyOn(console, "error").mockImplementation(logged);
  shortWaits({ [againAfterMs]: 0 });
});
afterEach(() => {
  ai.close();
  vi.restoreAllMocks();
  logged.mockReset();
  vi.stubEnv("AI_READER", "invented");
});

const googleHalf = inPieces(half).map((piece) => googlePiece(piece));
const used = { promptTokenCount: 1500, candidatesTokenCount: 100 };
const googleError = (code: number) => ({ error: { code, message: `Something about ${aiKeyMadeUp}.` } });
const claudeError = (type: string) => ({
  type: "error",
  error: { type, message: `Something about ${aiKeyMadeUp}.` },
});

it.each<[string, AiChoice, AiAnswer, string, number]>([
  ["Google, cut", flashLite, { events: googleHalf, ends: "cut" }, "cut", mostOf.google],
  ["Google, ended without its end", flashLite, { events: [7, ...googleHalf] }, "cut", mostOf.google],
  [
    "Google, cut, with what it had used",
    flashLite,
    { events: [...googleHalf, { ...googlePiece(""), usageMetadata: used }], ends: "cut" },
    ...(["cut", 700] as const),
  ],
  [
    "Google, overloaded",
    flashLite,
    { events: [...googleHalf, googleError(503)] },
    "saturated",
    mostOf.google,
  ],
  ["Google, broken", flashLite, { events: [...googleHalf, googleError(500)] }, "error", mostOf.google],
  ["Google, too long", flashLite, googleText(half, "MAX_TOKENS"), "unreadable", 1075],
  ["Anthropic, cut", haiku, { events: claudePieces(half), ends: "cut" }, "cut", mostOf.anthropic],
  [
    "Anthropic, overloaded",
    haiku,
    { events: [...claudePieces(half), claudeError("overloaded_error")] },
    ...(["saturated", mostOf.anthropic] as const),
  ],
  [
    "Anthropic, broken",
    haiku,
    { events: [...claudePieces(half), claudeError("api_error")] },
    ...(["error", mostOf.anthropic] as const),
  ],
  ["Anthropic, too long", haiku, claudeText(half, "max_tokens"), "unreadable", 275],
])(
  "ADR-0034 §6 and §9 RNF-23: %s: said incomplete, noted once, spent",
  async (...[, choice, answer, outcome, cost]) => {
    const app = await appWith(choice);
    ai.answers(answer);
    const { told, answer: last } = await see(app);
    expect(told).toEqual([...beginning, lineAt(0)]);
    expect(last).toEqual({
      status: 502,
      body: { code: "reading_incomplete", message: "The reading stopped halfway." },
    });
    expect(await attempts(app)).toMatchObject([{ outcome, cost_usd_e6: cost }]);
    expect([await spent(app), app.files(), ai.asked.length]).toEqual([[cost], [], 1]);
    // RF-AN-05: only what nobody expects goes to Anomalías; and nothing of the provider's words nor the key.
    const failures = await storedFailures(app);
    expect(failures).toHaveLength(outcome === "error" ? 1 : 0);
    const kept = [JSON.stringify(failures), ...logged.mock.calls.flat().map(String)].join("\n");
    for (const secret of [aiKeyMadeUp, "Something about", "Disco"]) expect(kept).not.toContain(secret);
  },
);

it("ADR-0034 §5: overloaded before writing anything costs nothing and is asked once more", async () => {
  const app = await appWith(haiku);
  ai.answers({ events: [...claudePieces(""), claudeError("overloaded_error")] }, claudeText(whole));
  expect((await see(app)).answer.status).toBe(200);
  expect(await attempts(app)).toMatchObject([
    { outcome: "saturated", cost_usd_e6: 0 },
    { outcome: "read", cost_usd_e6: 275 },
  ]);
});

it.each([
  ["silent past the wait between pieces", readingWaits.betweenPiecesMs],
  ["past the whole wait", readingWaits.liveMs],
])("RF-GE-09 ADR-0034 §5: %s, it is given up as cut", async (_, ms) => {
  const app = await appWith(flashLite);
  ai.answers({ events: googleHalf, ends: "silent" });
  shortWaits({ [ms]: 100 });
  const { told, answer } = await see(app);
  expect(told).toHaveLength(3);
  expect(answer).toMatchObject({ status: 502, body: { code: "reading_incomplete" } });
  expect(await attempts(app)).toMatchObject([{ outcome: "cut", cost_usd_e6: mostOf.google }]);
});

it("RF-GE-09: with no answer at all in 30 s, the refusal of always", async () => {
  const app = await appWith(flashLite);
  ai.answers({ isSilent: true });
  shortWaits({ [readingWaits.firstPieceMs]: 50 });
  const { told, answer } = await see(app);
  expect(told).toEqual(beginning);
  expect(answer).toMatchObject({ status: 504, body: { code: "reading_timeout" } });
  expect(await attempts(app)).toMatchObject([{ outcome: "timeout" }]);
});

it("RF-GE-09: not seen live, 30 s are the whole wait, though it had begun", async () => {
  const app = await appWith(flashLite);
  ai.answers({ events: googleHalf, ends: "silent" });
  shortWaits({ [readingWaits.firstPieceMs]: 100 });
  expect((await app.read(webpPhoto(1), { kind: "notebook" })).status).toBe(504);
  expect(await attempts(app)).toMatchObject([{ outcome: "timeout" }]);
});

it("ADR-0034 §5: what comes once it was given up is not waited for again", async () => {
  let late: ReadingFollow | undefined;
  vi.spyOn(reader, "read").mockImplementation((_kind, _image, follow) => {
    late = follow;
    return new Promise(() => undefined);
  });
  shortWaits({ [readingWaits.firstPieceMs]: 20 });
  const app = await appWith(null);
  expect((await app.read(webpPhoto(1))).status).toBe(504);
  const timers = vi.spyOn(globalThis, "setTimeout");
  late?.alive();
  expect(timers).not.toHaveBeenCalled();
});
