// RNF-29 (S11 NEW-22): the page loads again when a person leaves or signs in, with the notice on screen; when nothing could
// give it, it opens without loading.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { entryNotices, keptNotices } from "./keptNotices";
import { leftSession } from "./leftSession";
import { openFresh } from "./openFresh";

const state = vi.hoisted(() => ({ isSimulated: false }));
vi.mock("./api", () => ({
  get isSessionSimulated() {
    return state.isSimulated;
  },
}));

const replace = vi.fn();
const reload = vi.fn();
const replaceState = vi.fn();
const open = vi.fn();
const ask = vi.fn<() => Promise<{ ok: boolean }>>();
const texts = (): string[] => toastList.value.map(({ text }) => text);
const workerIs = (active: object | null): void => {
  if (!active)
    return void vi.stubGlobal("navigator", { serviceWorker: { getRegistration: async () => undefined } });
  vi.stubGlobal("navigator", { serviceWorker: { getRegistration: async () => ({ active }) } });
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  state.isSimulated = false;
  toastList.value = [];
  vi.stubGlobal("sessionStorage", memoryStorage({ length: 0 } as Storage));
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
  vi.stubGlobal("location", { replace, reload });
  vi.stubGlobal("history", { replaceState });
  vi.stubGlobal("fetch", ask);
  ask.mockResolvedValue({ ok: true });
  workerIs(null);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("S11 NEW-22: with the app kept by its worker, it loads without asking the server", async () => {
  workerIs({});
  await openFresh("/", { open });
  expect([replace.mock.calls, open.mock.calls, ask.mock.calls]).toEqual([[["/"]], [], []]);
});

it("RF-SC-21: the page goes only once what this device forgets is gone", async () => {
  workerIs({});
  let isGone = false;
  vi.spyOn(offlineDevice, "settled").mockImplementationOnce(async () => {
    expect(replace).not.toHaveBeenCalled();
    isGone = true;
  });
  await openFresh("/", { open });
  expect([isGone, replace.mock.calls]).toEqual([true, [["/"]]]);
});

it("S11 R-3: on a first visit it waits for the worker to keep the app; if it cannot, it asks the server", async () => {
  const registration: { active: object | null } = { active: null };
  const ready = Promise.resolve().then(() => (registration.active = {}));
  vi.stubGlobal("navigator", { serviceWorker: { ready, getRegistration: async () => registration } });
  expect(await openFresh("/", { open })).toBe(true);
  expect(ask).not.toHaveBeenCalled();
  const never = { ready: new Promise(() => undefined), getRegistration: async () => ({ active: null }) };
  vi.stubGlobal("navigator", { serviceWorker: never });
  const opening = openFresh("/", { open });
  await vi.advanceTimersByTimeAsync(10_000);
  expect(await opening).toBe(true);
  expect([ask.mock.calls.length, replace.mock.calls.length]).toEqual([1, 2]);
});

it("S11 NEW-22: without the worker, it loads if the server answers", async () => {
  vi.stubGlobal("navigator", {});
  await openFresh("/sell", { open });
  expect([replace.mock.calls, open.mock.calls]).toEqual([[["/sell"]], []]);
});

it("S11 NEW-22: without network or with the server down, it opens without loading, and no notice is left for later", async () => {
  showToast(entryNotices.left);
  ask.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await openFresh("/", { open });
  ask.mockResolvedValueOnce({ ok: false });
  await openFresh("/", { open });
  expect([replace.mock.calls, open.mock.calls]).toEqual([[], [["/"], ["/"]]]);
  keptNotices.show();
  expect(texts()).toEqual([entryNotices.left.text]);
});

it("S11 NEW-22: by itself it opens the address for the router", async () => {
  const dispatchEvent = vi.fn();
  vi.stubGlobal("dispatchEvent", dispatchEvent);
  vi.stubGlobal("PopStateEvent", class extends Event {});
  ask.mockResolvedValue({ ok: false });
  await openFresh("/");
  expect(replaceState).toHaveBeenCalledWith(null, "", "/");
  expect(dispatchEvent).toHaveBeenCalledTimes(1);
});

it("S11 NEW-22 ADR-0036 §4: signing in it reloads, which waits for the published version", async () => {
  await openFresh("/sell", { open, isSigningIn: true });
  expect([replaceState.mock.calls, reload.mock.calls.length, replace.mock.calls]).toEqual([
    [[null, "", "/sell"]],
    1,
    [],
  ]);
});

it("RF-US-14: with sample data nobody signs in: it never loads", async () => {
  state.isSimulated = true;
  await openFresh("/", { open });
  expect([replace.mock.calls, open.mock.calls]).toEqual([[], [["/"]]]);
});

it("S11 NEW-22: the notice is seen on the new page, once, though it went while the server answered", async () => {
  showToast(entryNotices.left);
  showToast({ text: "Otro aviso" });
  ask.mockImplementationOnce(async () => {
    toastList.value = [];
    showToast(entryNotices.again);
    return { ok: true };
  });
  await openFresh("/", { open });
  toastList.value = [];
  keptNotices.show();
  expect(texts()).toEqual([entryNotices.left.text, entryNotices.again.text]);
  toastList.value = [];
  keptNotices.show();
  expect(texts()).toEqual([]);
});

it("S11 NEW-22: only who signs in on the page itself makes it load again, not who comes back from Google", () => {
  leftSession.toGoogle();
  leftSession.fromGoogle("?google=in");
  expect(leftSession.hasComeBackHere()).toBe(false);
  leftSession.comeBack();
  expect(leftSession.hasComeBackHere()).toBe(true);
});
