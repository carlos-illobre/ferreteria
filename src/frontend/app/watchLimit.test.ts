// O-3 (RF-SC-11): a page already open stops showing Vender by itself once the limit without the server passes, and shows it again
// when the server answers.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { offlineSwitch } from "@domain/Offline/offlineSwitch";
import { serverContact } from "@domain/Offline/serverContact";
import { loadFailure } from "@modules/ui-kit/client/store/loadFailure";
import { screenReload } from "./screenReload";
import { watchLimit } from "./watchLimit";

const minute = 60_000;
const at = vi.hoisted(() => ({ screen: "sell" }));
vi.mock("./findScreen", () => ({ findScreen: () => ({ id: at.screen }) }));

let stop = (): void => undefined;
const answers = (): void => serverContact.onAnswer(new Date().toUTCString());
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("location", { pathname: "/" });
  vi.spyOn(offlineSwitch, "isOn").mockReturnValue(true);
  at.screen = "sell";
  answers();
  stop = watchLimit();
});
afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const reloadsIn = (what: () => void): number => {
  const before = screenReload.value;
  what();
  return screenReload.value - before;
};
const reloadsAfter = (ms: number): number => reloadsIn(() => void vi.advanceTimersByTime(ms));

it("O-3: once, past the 12 hours of a cut; and once more when the server answers", () => {
  serverContact.onSilence();
  expect(reloadsAfter(11 * 60 * minute)).toBe(0);
  expect(reloadsAfter(3 * 60 * minute)).toBe(1);
  // What did not load in the cut is left behind with it.
  loadFailure.value = { error: new Error("offline"), retry: async () => false };
  expect(reloadsIn(answers)).toBe(1);
  expect(loadFailure.value).toBeNull();
  expect(reloadsAfter(60 * minute)).toBe(0);
});

it("O-3: also when nobody touched it and no request found out about the cut: opening again finds out", () => {
  expect(reloadsAfter(13 * 60 * minute)).toBe(1);
  serverContact.onSilence();
  expect(reloadsIn(answers)).toBe(1);
});

it("quiet all that time with the server there, it opens again once, and that answer starts the count", () => {
  expect(reloadsAfter(13 * 60 * minute)).toBe(1);
  expect(reloadsIn(answers)).toBe(0);
  expect(reloadsAfter(11 * 60 * minute)).toBe(0);
  serverContact.onSilence();
  expect(reloadsIn(answers)).toBe(0);
});

it("only Vender, and only with the function on in this device (RF-SC-03)", () => {
  at.screen = "orders";
  expect(reloadsAfter(13 * 60 * minute)).toBe(0);
  answers();
  at.screen = "sell";
  vi.mocked(offlineSwitch.isOn).mockReturnValue(false);
  expect(reloadsAfter(13 * 60 * minute)).toBe(0);
});
