// RNF-23, ADR-0034 §6: a provider that does not say all it used: what it did say is charged, the thinking too; without any, the most the
// reading may cost. Never nothing, for lack of a field.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  claudePieces,
  fakeAi,
  flashLite,
  googlePiece,
  googleText,
  haiku,
  type AiAnswer,
  type FakeAi,
} from "./aiFixtures";
import type { AiChoice } from "./aiInUse";
import { appWith, attempts, page, see, spent } from "./liveReadingFixtures";

const whole = JSON.stringify(page);
let ai: FakeAi;

beforeEach(async () => {
  ai = await fakeAi(googleText(whole));
});
afterEach(() => {
  ai.close();
  vi.stubEnv("AI_READER", "invented");
});

const ended = (finishReason: string, usageMetadata?: object) => ({
  ...googlePiece("", { finishReason }),
  ...(usageMetadata && { usageMetadata }),
});
const begun = { ...googlePiece(""), usageMetadata: { promptTokenCount: 1500 } };
const claudeEnd = (usage?: object) => [
  { type: "message_delta", delta: { stop_reason: "end_turn" }, ...(usage && { usage }) },
  { type: "message_stop" },
];
const claudeStart = { type: "message_start", message: { content: [] } };
const none = [0, 0];
const mostOf = { google: 22_880, anthropic: 4896 };

it.each<[string, AiChoice, AiAnswer, number[], number]>([
  [
    "Google, it only thought until its most",
    flashLite,
    { events: [ended("MAX_TOKENS", { promptTokenCount: 1500, thoughtsTokenCount: 8188 })] },
    [1500, 8188],
    20_920,
  ],
  [
    "Google, its last count after its end",
    flashLite,
    {
      events: [
        googlePiece(whole),
        ended("STOP"),
        { usageMetadata: { promptTokenCount: 1500, thoughtsTokenCount: 50 } },
      ],
    },
    [1500, 50],
    575,
  ],
  [
    "Google, the photo blocked",
    flashLite,
    { events: [{ promptFeedback: { blockReason: "SAFETY" }, usageMetadata: { promptTokenCount: 1500 } }] },
    [1500, 0],
    450,
  ],
  [
    "Google, only the photo counted, before it wrote",
    flashLite,
    { events: [begun, googlePiece(whole), ended("STOP")] },
    none,
    mostOf.google,
  ],
  [
    "Google, a count of nothing",
    flashLite,
    { events: [googlePiece(whole), ended("STOP", {})] },
    none,
    mostOf.google,
  ],
  [
    "Anthropic, without the tokens written",
    haiku,
    { events: [...claudePieces(whole), ...claudeEnd()] },
    none,
    mostOf.anthropic,
  ],
  [
    "Anthropic, without the tokens taken in",
    haiku,
    { events: [claudeStart, ...claudePieces(whole).slice(1), ...claudeEnd({ output_tokens: 250 })] },
    none,
    mostOf.anthropic,
  ],
])("RNF-23: %s", async (...[, choice, answer, [input, output], cost]) => {
  const app = await appWith(choice);
  ai.answers(answer);
  await see(app);
  expect(await attempts(app)).toMatchObject([
    { input_tokens: input, output_tokens: output, cost_usd_e6: cost },
  ]);
  expect(await spent(app)).toEqual([cost]);
});

it("RNF-23: a page whole without its count is read all the same", async () => {
  const unsaid: [AiChoice, AiAnswer][] = [
    [flashLite, { events: [googlePiece(whole), ended("STOP")] }],
    [haiku, { events: [...claudePieces(whole), ...claudeEnd()] }],
  ];
  for (const [choice, answer] of unsaid) {
    const app = await appWith(choice);
    ai.answers(answer);
    expect((await see(app)).answer).toMatchObject({ status: 200, body: { document: page } });
  }
});
