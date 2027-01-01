// Tests only (ADR-0034 §2, ADR-0046): the AI providers, invented: a server of this machine that answers what the test says, reached
// through the global fetch, so the adapter's own request goes over HTTP. Whatever address is asked goes to it: no test
// reaches a real one. Keys are invented.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { vi } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import { aiModels } from "@shared/reading/aiModels";
import type { AiChoice } from "./aiInUse";

export const aiKeyMadeUp = "clave-inventada-1234";

export interface AiAnswer {
  status?: number;
  body?: unknown;
  // It never answers.
  isSilent?: boolean;
  // A 200 that comes event by event (server-sent events), and how it ends: whole, unless it is cut or goes silent.
  events?: unknown[];
  ends?: "cut" | "silent";
}

export interface AiAsked {
  url: string;
  // In the header of either provider.
  key: unknown;
  body: Record<string, unknown>;
}

// Cut anywhere, as they cut it.
export const inPieces = (text: string): string[] => text.match(/[^]{1,40}/g) ?? [];

// A 200 of Google with this text, and what it says it used.
export const googlePiece = (text: string, more: Record<string, unknown> = {}): Record<string, unknown> => ({
  candidates: [{ content: { role: "model", parts: [{ text }] }, ...more }],
});
export const googleText = (text: string, finishReason = "STOP"): AiAnswer => ({
  events: [
    { ...googlePiece(""), usageMetadata: { promptTokenCount: 1500 } },
    ...inPieces(text).map((piece) => googlePiece(piece)),
    {
      ...googlePiece("", { finishReason }),
      usageMetadata: { promptTokenCount: 1500, candidatesTokenCount: 200, thoughtsTokenCount: 50 },
    },
  ],
});

// The same of Anthropic: what it thought comes first, in a block without text.
export const claudePieces = (text: string): unknown[] => [
  { type: "message_start", message: { content: [], usage: { input_tokens: 1500, output_tokens: 1 } } },
  { type: "content_block_start", index: 0, content_block: { type: "thinking", thinking: "" } },
  { type: "content_block_delta", index: 0, delta: { type: "thinking_delta", thinking: "" } },
  { type: "ping" },
  ...inPieces(text).map((piece) => ({
    ...{ type: "content_block_delta", index: 1 },
    delta: { type: "text_delta", text: piece },
  })),
];
export const claudeText = (text: string, stop_reason = "end_turn"): AiAnswer => ({
  events: [
    ...claudePieces(text),
    { type: "message_delta", delta: { stop_reason }, usage: { output_tokens: 250 } },
    { type: "message_stop" },
  ],
});

export const claudeRefusal = (status: number, type = "api_error"): AiAnswer => ({
  status,
  body: { type: "error", error: { type, message: `Something about ${aiKeyMadeUp}.` } },
});

export const googleRefusal = (status: number, error: Record<string, unknown> = {}): AiAnswer => ({
  status,
  // As the real one may, it says the key back.
  body: { error: { code: status, message: `Something about ${aiKeyMadeUp}.`, ...error } },
});

const textOf = async (request: IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString();
};

const stream = (response: ServerResponse, events: unknown[], ends: AiAnswer["ends"]): void => {
  response.writeHead(200, { "Content-Type": "text/event-stream" });
  const text = events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join("");
  if (ends === "silent") response.write(text);
  else if (ends === "cut") response.write(text, () => response.destroy());
  else response.end(text);
};

const answerWhole = (response: ServerResponse, { status = 200, body = {} }: AiAnswer): void => {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(typeof body === "string" ? body : JSON.stringify(body));
};

const answerWith = (response: ServerResponse, answer: AiAnswer): void => {
  if (answer.isSilent) return;
  if (answer.events) return stream(response, answer.events, answer.ends);
  answerWhole(response, answer);
};

export interface FakeAi {
  asked: AiAsked[];
  // The next answers, in order; the last one, from then on.
  answers: (...next: AiAnswer[]) => void;
  close: () => void;
}

const realFetch = globalThis.fetch;

export const fakeAi = async (...first: AiAnswer[]): Promise<FakeAi> => {
  const asked: AiAsked[] = [];
  let queue = first;
  const next = (): AiAnswer => (queue.length > 1 ? queue.shift() : queue[0]) as AiAnswer;
  const server = createServer((request, response) => {
    void textOf(request).then((text) => {
      const { headers, url } = request;
      const body = JSON.parse(text) as AiAsked["body"];
      asked.push({ url: String(url), key: headers["x-goog-api-key"] ?? headers["x-api-key"], body });
      answerWith(response, next());
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const here = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) =>
    realFetch(url.replace(new URL(url).origin, here), init),
  );
  return {
    asked,
    answers: (...answers) => (queue = answers),
    close: () => {
      server.closeAllConnections();
      server.close();
      vi.unstubAllGlobals();
    },
  };
};

// As Claves de servicios leaves it; without a key, only the model.
export const chooseAi = async (
  { db, filesDir }: Pick<TestApp, "db" | "filesDir">,
  { model }: AiChoice,
  key: string | null = aiKeyMadeUp,
): Promise<void> => {
  vi.stubEnv("AI_READER", "");
  const updated_at = "2026-12-16T15:00:00.000Z";
  await db.insertInto("public_setting").values({ id: "photoAiModel", value: model, updated_at }).execute();
  const file = aiModels[model].provider === "google" ? "photo-gemini-key" : "photo-claude-key";
  if (key) await writeSecret(secretsDirOf(filesDir), file, key);
};

export const flashLite: AiChoice = { model: "gemini-3.5-flash-lite" };
export const haiku: AiChoice = { model: "claude-haiku-5-5" };

// The waits (ADR-0034 §5) that a test does not live through: each of these, in milliseconds, lasts what it says here.
export const shortWaits = (lasts: Record<number, number>): void => {
  const { setTimeout: later } = globalThis;
  vi.stubGlobal("setTimeout", (run: () => void, ms = 0) => later(run, lasts[ms] ?? ms));
};
