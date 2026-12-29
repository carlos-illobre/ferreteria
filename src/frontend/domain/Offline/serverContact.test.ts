// RF-SC-11, RF-SC-18 (ADR-0060 §6, §7): whether the server answers, and what time it is there.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { serverContact } from "./serverContact";

const minute = 60_000;

beforeEach(() => vi.useFakeTimers({ now: new Date("2026-12-16T12:00:00.000Z") }));
afterEach(() => vi.useRealTimers());

it("RF-SC-11: a cut from the first silence to the next answer; before any answer, too long", () => {
  expect(serverContact.isUnknown()).toBe(true);
  expect(serverContact.isTooLong(12)).toBe(true);
  serverContact.onSilence();
  expect(serverContact.isCut.value).toBe(true);
  serverContact.onAnswer("Wed, 16 Dec 2026 15:00:00 GMT");
  expect(serverContact.isCut.value).toBe(false);
  vi.advanceTimersByTime(90 * minute);
  serverContact.onSilence();
  expect(serverContact.now()).toMatchObject({ time: "2026-12-16T16:30:00.000Z", isSure: true });
  expect(serverContact.isUnknown()).toBe(false);
  expect([serverContact.isTooLong(1), serverContact.isTooLong(2)]).toEqual([true, false]);
});

it("an answer that does not say its time ends the cut and changes no time", () => {
  serverContact.onAnswer("Wed, 16 Dec 2026 15:00:00 GMT");
  vi.advanceTimersByTime(minute);
  serverContact.onSilence();
  for (const date of [null, "yesterday"]) serverContact.onAnswer(date);
  expect(serverContact.isCut.value).toBe(false);
  expect(serverContact.now().time).toBe("2026-12-16T15:01:00.000Z");
});
