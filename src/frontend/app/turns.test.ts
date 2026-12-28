// S11 NEW-4 NEW-7 NEW-9: what the tabs of the browser know of each other: which ones have something not saved; and a wait
// that never lasts for ever; without locks nobody waits.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { holdFailures } from "./holdFailures";
import { holdWhile, inTurn, tabsPending, within } from "./turns";
import { fakeLocks } from "./turnsFixtures";

const heard = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));

beforeEach(() => vi.stubGlobal("navigator", { locks: fakeLocks() }));
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
  toastList.value = [];
});

it("S11 NEW-7: a tab knows of another with something on its way, or failed, until it is saved; not of itself", async () => {
  vi.resetModules();
  const other = await import("./turns");
  let settle = (): void => undefined;
  holdWhile(new Promise<void>((resolve) => (settle = resolve)));
  await heard();
  expect([await tabsPending(), (await other.tabsPending()).length]).toEqual([[], 1]);
  settle();
  await heard();
  expect(await other.tabsPending()).toEqual([]);
  const stop = holdFailures();
  const close = showFailure({ text: "x", retriedText: "", onRetry: async () => true });
  await heard();
  expect(await other.tabsPending()).toHaveLength(1);
  close();
  await heard();
  expect(await other.tabsPending()).toEqual([]);
  stop();
});

it("S11 NEW-7: no wait lasts more than its time, nor fails", async () => {
  vi.useFakeTimers();
  const never = within(new Promise(() => undefined));
  await vi.advanceTimersByTimeAsync(5000);
  await expect(never).resolves.toBeUndefined();
  await expect(within(Promise.reject(new Error("no network")))).resolves.toBeUndefined();
});

it("a lock without a name, or a browser that says none, is no tab of ours", async () => {
  vi.stubGlobal("navigator", { locks: { query: async () => ({ held: [{}] }) } });
  expect(await tabsPending()).toEqual([]);
  vi.stubGlobal("navigator", { locks: { query: async () => ({}) } });
  expect(await tabsPending()).toEqual([]);
});

it("S11 NEW-9: without locks nobody waits, and nothing fails", async () => {
  vi.stubGlobal("navigator", {});
  holdWhile(new Promise(() => undefined));
  expect(await tabsPending()).toEqual([]);
  await expect(inTurn("x", async () => 1)).resolves.toBe(1);
});
