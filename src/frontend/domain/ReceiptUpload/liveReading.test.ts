// RF-GE-09, ADR-0034 §9: a photo seen while it is read: the stages the screen gets, the answer of always, and a retry while the
// first try still runs, which waits for its answer.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Live } from "@lib/http/sendLive";
import type { ReadingStage } from "@shared/reading/types";
import { readPhoto } from "./readPhoto";

const shrunk = new Blob(["webp"], { type: "image/webp" });
vi.mock("@lib/image/shrinkImage", () => ({ shrinkImage: vi.fn(async () => shrunk) }));

const tries: ((live: Live) => Response)[] = [];
const asked = vi.fn();
vi.mock("@lib/http/sendLive", () => ({
  sendLive: (live: Live) => async (path: string, init: RequestInit) => {
    asked(path, init);
    return (tries.shift() as (live: Live) => Response)(live);
  },
}));

const json = (value: unknown, status = 200): Response => Response.json(value, { status });
const running = (): Response => json({ code: "idempotency_in_progress", message: "" }, 409);
const read = { readingId: "r1", document: { lines: [1] }, spend: "ok" };
const stages: ReadingStage<number>[] = [];
const see = (): Promise<unknown> =>
  readPhoto<unknown, number>("/api/x/read", new Blob(["photo"]), (stage) => void stages.push(stage));

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  asked.mockReset();
  tries.length = 0;
  stages.length = 0;
});

it("ADR-0034 §9: the bytes sent, what the server tells and, last, the reading", async () => {
  tries.push(({ onSent, onTold }) => {
    onSent(2, 4);
    onTold({ stage: "element", element: 1, count: 1 });
    return json(read);
  });
  expect(await see()).toEqual(read);
  expect(stages).toEqual([
    { stage: "sending", sent: 2, total: 4 },
    { stage: "element", element: 1, count: 1 },
  ]);
  expect(asked).toHaveBeenCalledWith(
    "/api/x/read",
    expect.objectContaining({ method: "POST", body: shrunk }),
  );
});

it("RF-GE-09: the first try still running, it waits for its answer with the same key", async () => {
  tries.push(
    running,
    ({ onSent }) => (onSent(1, 4), running()),
    () => json(read),
  );
  const reading = see();
  await vi.advanceTimersByTimeAsync(15_000);
  expect(await reading).toEqual(read);
  expect(stages).toEqual([{ stage: "looking" }, { stage: "looking" }]);
  const keys = asked.mock.calls.map(
    ([, init]) => (init as { headers: Record<string, string> }).headers["Idempotency-Key"],
  );
  expect([keys.length, new Set(keys).size]).toEqual([3, 1]);
});

it("RF-GE-09: longer than any reading lasts, it fails; another refusal, or nobody reading it, at once", async () => {
  tries.push(...Array.from({ length: 5 }, () => running));
  const reading = see().catch((error: unknown) => error);
  await vi.advanceTimersByTimeAsync(95_000);
  expect(await reading).toMatchObject({ code: "idempotency_in_progress" });
  for (const code of ["ai_cap_reached", "idempotency_unanswered"]) {
    tries.push(() => json({ code, message: "" }, 409));
    await expect(see()).rejects.toMatchObject({ code });
  }
});

it("ADR-0034 §9: its file did not come: the photo is read all the same, unseen", async () => {
  vi.resetModules();
  vi.doMock("./liveReading", () => {
    throw new Error("no network");
  });
  vi.stubGlobal("fetch", async () => json(read));
  const { readPhoto: again } = await import("./readPhoto");
  expect(
    await again("/api/x/read", new Blob(["photo"]), (stage) => void stages.push(stage as never)),
  ).toEqual(read);
  expect(stages).toEqual([]);
  vi.unstubAllGlobals();
});
