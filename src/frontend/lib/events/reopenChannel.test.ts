// The event channel after the server closed it for good, as a 502 of the proxy while it restarts (ADR-0030 §1, RNF-14):
// it opens again by itself with the screen visible, less and less often, and asks for what was missed.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fakeEachTest, FakeEventSource, open, show } from "./fakeEventSource";
import { listenServerEvent, restartEvents } from "./listenServerEvent";
import { waitMs } from "./reopening";

fakeEachTest();

const asked = vi.fn<typeof fetch>();
const answers = (status: number): void =>
  void asked.mockImplementation(() => Promise.resolve(new Response(null, { status })));
const missed = vi.fn();
let stop: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, "random").mockReturnValue(1);
  vi.stubGlobal("fetch", asked);
  answers(200);
  stop = listenServerEvent("catalogChanged", () => undefined, { onMissed: missed });
});
afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
  asked.mockReset();
  missed.mockReset();
});

const last = (): FakeEventSource => FakeEventSource.opened.at(-1) as FakeEventSource;
const refuse = (): void => last().fail({ isForGood: true });

it("closed for good, it opens again once the server answers, and only then asks for what was missed", async () => {
  last().open();
  expect(missed).not.toHaveBeenCalled();
  refuse();
  await vi.advanceTimersByTimeAsync(1_999);
  expect(FakeEventSource.opened).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(FakeEventSource.opened).toHaveLength(2);
  expect(missed).not.toHaveBeenCalled();
  last().open();
  expect(missed).toHaveBeenCalledOnce();
});

it.each([502, 429, 0])(
  "while the server is not there (%i), it only asks, each time after twice the wait, up to a minute",
  async (status) => {
    if (status) answers(status);
    else asked.mockRejectedValue(new TypeError("offline"));
    refuse();
    for (const [ms, count] of [
      [2_000, 1],
      [4_000, 2],
      [8_000, 3],
      [16_000, 4],
      [32_000, 5],
      [60_000, 6],
      [60_000, 7],
    ] as const) {
      await vi.advanceTimersByTimeAsync(ms - 1);
      expect(asked).toHaveBeenCalledTimes(count - 1);
      await vi.advanceTimersByTimeAsync(1);
      expect(asked).toHaveBeenCalledTimes(count);
    }
    expect(FakeEventSource.opened).toHaveLength(1);
  },
);

it("half of the wait is at random, so the devices do not come back all at once", () => {
  expect([waitMs(0, 0), waitMs(0, 0.5), waitMs(0, 1), waitMs(9, 0)]).toEqual([1_000, 1_500, 2_000, 30_000]);
});

it("once it opened, the next cut waits little again", async () => {
  answers(502);
  refuse();
  await vi.advanceTimersByTimeAsync(6_000);
  answers(200);
  await vi.advanceTimersByTimeAsync(8_000);
  last().open();
  refuse();
  await vi.advanceTimersByTimeAsync(2_000);
  expect(FakeEventSource.opened).toHaveLength(3);
});

it("hidden, nothing is asked nor opened, not even with a question on its way; seen again, it opens at once", async () => {
  refuse();
  show("hidden");
  await vi.advanceTimersByTimeAsync(600_000);
  expect(asked).not.toHaveBeenCalled();
  show("visible");
  expect(open()).toHaveLength(1);
  const answer: { late?: (response: Response) => void } = {};
  asked.mockReturnValue(new Promise((done) => (answer.late = done)));
  refuse();
  await vi.advanceTimersByTimeAsync(2_000);
  show("hidden");
  answer.late?.(new Response(null, { status: 200 }));
  await vi.advanceTimersByTimeAsync(600_000);
  expect(open()).toEqual([]);
});

it("RF-US-10: refused because the session ended (401), it is not tried again", async () => {
  answers(401);
  refuse();
  await vi.advanceTimersByTimeAsync(2_000);
  expect(FakeEventSource.opened).toHaveLength(2);
  refuse();
  await vi.advanceTimersByTimeAsync(600_000);
  expect(FakeEventSource.opened).toHaveLength(2);
  expect(asked).toHaveBeenCalledOnce();
});

it("RF-US-10: once somebody comes in again, it opens at once and asks for what was missed; hidden, when seen", async () => {
  answers(401);
  last().open();
  refuse();
  await vi.advanceTimersByTimeAsync(2_000);
  refuse();
  restartEvents();
  expect(open()).toHaveLength(1);
  last().open();
  expect(missed).toHaveBeenCalledOnce();
  show("hidden");
  restartEvents();
  expect(open()).toEqual([]);
  show("visible");
  last().open();
  expect(missed).toHaveBeenCalledTimes(2);
});

it("cut by the network, the browser opens it again itself; what was missed is asked for too", async () => {
  // This one has nothing to ask for: a code read meanwhile is read again.
  const stopScan = listenServerEvent("scan", () => undefined);
  last().open();
  last().fail({ isForGood: false });
  await vi.advanceTimersByTimeAsync(600_000);
  expect(asked).not.toHaveBeenCalled();
  last().open();
  last().open();
  expect(missed).toHaveBeenCalledOnce();
  stopScan();
});
