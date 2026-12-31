// Tests only (ADR-0034 §2, ADR-0046): Google, invented: a server of this machine that answers what the test says, reached
// through the global fetch, so the adapter's own request goes over HTTP. Any other address is refused: no test
// reaches the real one. Keys are invented.
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { vi } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import type { AiChoice } from "./aiInUse";

export const googleKey = "clave-inventada-de-google-1234";

export interface GoogleAnswer {
  status?: number;
  body?: unknown;
  // It never answers.
  isSilent?: boolean;
}

export interface GoogleAsked {
  url: string;
  key: string | string[] | undefined;
  body: {
    systemInstruction: { parts: { text: string }[] };
    contents: { parts: { text?: string; inlineData?: { mimeType: string; data: string } }[] }[];
    generationConfig: Record<string, unknown>;
  };
}

// A 200 of generateContent with this text, and what it says it used.
export const googleText = (text: string, finishReason = "STOP"): GoogleAnswer => ({
  body: {
    candidates: [{ finishReason, content: { role: "model", parts: [{ text }] } }],
    usageMetadata: { promptTokenCount: 1500, candidatesTokenCount: 200, thoughtsTokenCount: 50 },
  },
});

export const googleRefusal = (status: number, error: Record<string, unknown> = {}): GoogleAnswer => ({
  status,
  // As the real one may, it says the key back.
  body: { error: { code: status, message: `Something about ${googleKey}.`, ...error } },
});

const textOf = async (request: IncomingMessage): Promise<string> => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString();
};

const answerWith = (response: ServerResponse, { status = 200, body = {}, isSilent }: GoogleAnswer): void => {
  if (isSilent) return;
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(typeof body === "string" ? body : JSON.stringify(body));
};

export interface FakeGoogle {
  asked: GoogleAsked[];
  // The next answers, in order; the last one, from then on.
  answers: (...next: GoogleAnswer[]) => void;
  close: () => void;
}

const google = "https://generativelanguage.googleapis.com";
const realFetch = globalThis.fetch;

export const fakeGoogle = async (...first: GoogleAnswer[]): Promise<FakeGoogle> => {
  const asked: GoogleAsked[] = [];
  let queue = first;
  const next = (): GoogleAnswer => (queue.length > 1 ? queue.shift() : queue[0]) as GoogleAnswer;
  const server = createServer((request, response) => {
    void textOf(request).then((text) => {
      const { headers, url } = request;
      const body = JSON.parse(text) as GoogleAsked["body"];
      asked.push({ url: String(url), key: headers["x-goog-api-key"], body });
      answerWith(response, next());
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const here = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    if (!url.startsWith(google)) throw new Error("The tests ask nobody else.");
    return realFetch(url.replace(google, here), init);
  });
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
  { model, plan }: AiChoice,
  key: string | null = googleKey,
): Promise<void> => {
  vi.stubEnv("AI_READER", "");
  const updated_at = "2026-12-16T15:00:00.000Z";
  await db
    .insertInto("public_setting")
    .values([
      { id: "aiModel", value: model, updated_at },
      { id: "aiPlan", value: plan, updated_at },
    ])
    .execute();
  if (key) await writeSecret(secretsDirOf(filesDir), "gemini-key", key);
};

export const freeLite: AiChoice = { model: "gemini-3.5-flash-lite", plan: "free" };
export const paidLite: AiChoice = { ...freeLite, plan: "paid" };
