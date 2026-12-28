// S11 NEW-4 NEW-7 NEW-9: turns between the tabs of the browser: whoever closes the session waits for what the others have on
// their way, but not for ever; without locks nobody waits.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { allSent, holdWhile, inTurn, within } from "./turns";
import { fakeLocks } from "./turnsFixtures";

beforeEach(() => vi.stubGlobal("navigator", { locks: fakeLocks() }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("S11 NEW-7: waits for what is on its way", async () => {
  let settle = (): void => undefined;
  holdWhile(new Promise<void>((resolve) => (settle = resolve)));
  let isOver = false;
  const all = allSent().then(() => (isOver = true));
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(isOver).toBe(false);
  settle();
  await all;
});

it("S11 NEW-7: a tab that never answers is not waited for more than its time", async () => {
  const time = new AbortController();
  vi.spyOn(AbortSignal, "timeout").mockReturnValueOnce(time.signal);
  holdWhile(new Promise(() => undefined));
  const all = allSent();
  time.abort();
  await expect(all).resolves.toBeUndefined();
  vi.useFakeTimers();
  const never = within(new Promise(() => undefined));
  await vi.advanceTimersByTimeAsync(5000);
  await expect(never).resolves.toBeUndefined();
  await expect(within(Promise.reject(new Error("no network")))).resolves.toBeUndefined();
});

it("S11 NEW-9: without locks nobody waits, and nothing fails", async () => {
  vi.stubGlobal("navigator", {});
  holdWhile(new Promise(() => undefined));
  await allSent();
  await expect(inTurn("x", async () => 1)).resolves.toBe(1);
});
