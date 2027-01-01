// ADR-0054 §8, ADR-0034 §9: an action seen while it is done, against an invented XMLHttpRequest: what went out, what the
// server tells whatever the pieces it comes in, its answer as if nobody had looked, and a stream cut before it, or gone silent.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { http } from "./http";
import { httpSettings } from "./httpSettings";
import { sendLive } from "./sendLive";

const sent: FakeRequest[] = [];

class FakeRequest {
  upload: { onprogress?: (event: { loaded: number; total: number }) => void } = {};
  onprogress = (): void => undefined;
  onload = (): void => undefined;
  onerror = (): void => undefined;
  onloadend = (): void => undefined;
  abort = vi.fn();
  status = 200;
  responseText = "";
  type = "text/event-stream";
  headers: Record<string, string> = {};
  opened: string[] = [];
  body: unknown;
  open(...opened: string[]): void {
    this.opened = opened;
  }
  setRequestHeader(name: string, value: string): void {
    this.headers[name.toLowerCase()] = value;
  }
  getResponseHeader(): string | null {
    return this.type || null;
  }
  getAllResponseHeaders(): string {
    return `Content-Type: ${this.type}\r\nDate: Wed, 16 Dec 2026 15:00:00 GMT\r\n\r\n`;
  }
  send(body: unknown): void {
    this.body = body;
    sent.push(this);
  }
  comes(text: string): void {
    this.responseText += text;
    this.onprogress();
  }
  // The whole answer of a server that tells nothing.
  answers(status: number, body: unknown): void {
    Object.assign(this, { status, type: "application/json", responseText: JSON.stringify(body) });
    this.onprogress();
    this.onload();
  }
}

const seen = { onSent: vi.fn(), onTold: vi.fn(), silenceMs: 1000 };
const photo = new Blob(["webp"], { type: "image/webp" });
const upload = (): Promise<unknown> =>
  http.uploadSeen("/api/x/read", { file: photo, send: sendLive(seen) }, "k1");
const event = (value: unknown): string => `data: ${JSON.stringify(value)}\n\n`;
const asked = (at = 0): Promise<FakeRequest> =>
  vi.waitFor(() => sent.at(at) ?? Promise.reject(new Error("none")));

beforeEach(() => vi.stubGlobal("XMLHttpRequest", FakeRequest));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  sent.length = 0;
  Object.assign(httpSettings, { contact: null, signInAgain: null });
});

it("ADR-0054 §8: goes out as any action, asking to see it; the bytes sent and what is told come as they do", async () => {
  const onAnswer = vi.fn();
  httpSettings.contact = { onAnswer, onSilence: vi.fn() };
  const answer = upload();
  const request = await asked();
  expect(request).toMatchObject({ opened: ["POST", "/api/x/read"], body: photo });
  expect(request.headers).toMatchObject({
    ...{ accept: "text/event-stream", "content-type": "image/webp", "idempotency-key": "k1" },
    "x-api-version": "0",
  });
  request.upload.onprogress?.({ loaded: 2, total: 4 });
  expect(seen.onSent.mock.calls).toEqual([[2, 4]]);
  const text = event({ told: { n: 1 } }) + event({ told: "dos\n\n«2»" });
  for (const char of text) request.comes(char);
  expect(seen.onTold.mock.calls).toEqual([[{ n: 1 }], ["dos\n\n«2»"]]);
  request.comes(event({ answer: { status: 200, body: '{"id":"r1"}' } }));
  request.onload();
  expect(await answer).toEqual({ id: "r1" });
  // The stream's time is of when it began.
  expect(onAnswer).toHaveBeenCalledWith(null);
});

it("ADR-0054 §8: all at once at the end, behind a proxy that held it back, is the same", async () => {
  const answer = upload();
  const request = await asked();
  request.responseText = event({ told: 1 }) + event({ answer: { status: 200, body: "{}" } });
  request.onload();
  expect(await answer).toEqual({});
  expect(seen.onTold).toHaveBeenCalledTimes(1);
});

it("ADR-0028 §7: told halfway, a failure is the one it would have been", async () => {
  const answer = upload();
  const failure = { code: "reading_incomplete", message: "Halfway." };
  (await asked()).comes(event({ answer: { status: 502, body: JSON.stringify(failure) } }));
  await expect(answer).rejects.toMatchObject({ kind: "saveFailed", status: 502, code: "reading_incomplete" });
});

it("RF-US-10: a server that tells nothing answers as always: signed in again, it goes again", async () => {
  httpSettings.signInAgain = async () => true;
  const answer = upload();
  (await asked()).answers(401, { code: "session_expired", message: "" });
  (await asked(1)).answers(200, { id: "r2" });
  expect(await answer).toEqual({ id: "r2" });
  expect(seen.onTold).not.toHaveBeenCalled();
});

it.each([
  ["the network fell", (request: FakeRequest) => request.onerror()],
  ["the stream ended without its answer", (request: FakeRequest) => request.onload()],
])("RF-GE-05: %s: nobody knows whether it was done", async (_, cut) => {
  const answer = upload();
  const request = await asked();
  request.comes(event({ told: 1 }));
  cut(request);
  await expect(answer).rejects.toMatchObject({ kind: "offline", status: 0 });
});

it("ADR-0054 §8: without a type nor a method, a read as it comes", async () => {
  const answer = sendLive(seen)("/api/x", {});
  const request = await asked();
  Object.assign(request, { type: "", responseText: "hola" });
  request.onload();
  expect(await (await answer).text()).toBe("hola");
  expect(request.opened[0]).toBe("GET");
});

it("RF-GE-09: with no sign for too long it is given up, each one counting again; ended, nothing waits", async () => {
  vi.useFakeTimers();
  const answer = sendLive(seen)("/api/x/read", { method: "POST" }).catch((error: unknown) => error);
  const [request] = sent as [FakeRequest];
  vi.advanceTimersByTime(900);
  request.upload.onprogress?.({ loaded: 1, total: 4 });
  vi.advanceTimersByTime(900);
  request.comes(event({ told: 1 }));
  vi.advanceTimersByTime(900);
  expect(request.abort).not.toHaveBeenCalled();
  vi.advanceTimersByTime(100);
  expect(request.abort).toHaveBeenCalledOnce();
  expect(await answer).toBeInstanceOf(TypeError);
  void sendLive(seen)("/api/x/read", { method: "POST" });
  sent[1]?.onloadend();
  expect(vi.getTimerCount()).toBe(0);
  vi.useRealTimers();
});
