// RF-GE-05 RNF-29 (S11 NEW-7): a sale the person was told was charged is not lost when they leave before the server has it: it
// is kept with whose it is, goes with its same key, and only for that same account.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { http } from "@lib/http/http";
import { httpSettings } from "@lib/http/httpSettings";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { dropFailures } from "@modules/ui-kit/client/ui/Toast/dropFailures";
import { sendWaiting } from "@modules/ui-kit/client/ui/Toast/sendWaiting";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { keptPosts } from "./keptPosts";
import { fakeLocks } from "./turnsFixtures";

const me = accountMark("usuario1@ejemplo.com");
const other = accountMark("usuario2@ejemplo.com");
const FAILED = "No se pudo guardar el cobro de $ 95.000";
const SAVED = "Se guardó el cobro de $ 95.000";

const fetched = vi.fn<typeof fetch>();
const answers = (): Response => new Response("{}", { status: 200 });
const texts = (): string[] => toastList.value.map(({ text }) => text);
// What was sent: the key, the instant it was done and the body.
const sent = (): unknown[] =>
  fetched.mock.calls.map(([path, init]) => {
    const headers = new Headers(init?.headers);
    return [path, headers.get("Idempotency-Key"), headers.get("Acted-At"), init?.body];
  });

const charge = (
  send = (key: string): Promise<unknown> => http.post("/api/sell/charge", { total: 95 }, key),
): void =>
  sendWithUndo({
    toast: { text: "Cobrado · $ 95.000", isOk: true },
    ...{ send, undo: vi.fn(), failedText: FAILED, savedText: SAVED },
  });

// The person leaves with that charge waiting: it is sent, and kept until saved.
const leave = async (): Promise<void> => {
  const all = sendWaiting();
  keptPosts.keep(me);
  await all;
};

// The page is another: nothing of the one before is in memory.
const reopened = (): void => {
  dropFailures();
  fetched.mockClear();
};

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage({ length: 0 } as Storage));
  vi.stubGlobal("navigator", { locks: fakeLocks() });
  vi.stubGlobal("fetch", fetched);
  httpSettings.onSaved = keptPosts.forget;
  fetched.mockImplementation(async () => answers());
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  httpSettings.onSaved = null;
  toastList.value = [];
});

describe("a charge the server does not have yet", () => {
  it("S11 NEW-7: saved while leaving, nothing is kept", async () => {
    charge();
    await leave();
    expect(fetched).toHaveBeenCalledTimes(1);
    fetched.mockClear();
    await keptPosts.send(me);
    keptPosts.say(me);
    expect([fetched.mock.calls, texts()]).toEqual([[], []]);
  });

  it("S11 NEW-7: without network it is kept and says so; it goes once for that same account, with its key and its instant", async () => {
    fetched.mockRejectedValue(new Error("offline"));
    charge();
    await leave();
    const first = sent();
    expect(texts()).toEqual([FAILED]);
    // The notice of this page is that same one.
    keptPosts.say(me);
    expect(texts()).toEqual([FAILED]);
    reopened();
    await keptPosts.send(me);
    keptPosts.say(me);
    expect([sent(), texts()]).toEqual([first, [FAILED]]);
    // Another account neither sends it nor hears of it.
    reopened();
    await keptPosts.send(other);
    keptPosts.say(other);
    expect([sent(), texts()]).toEqual([[], []]);
    keptPosts.say(me);
    fetched.mockImplementation(async () => answers());
    await keptPosts.send(me);
    expect([sent(), texts()]).toEqual([first, [SAVED]]);
    reopened();
    await keptPosts.send(me);
    expect(sent()).toEqual([]);
  });

  it("RF-GE-05: «Reintentar» on its notice sends it too, and says whether it went", async () => {
    fetched.mockRejectedValue(new Error("offline"));
    charge();
    await leave();
    reopened();
    keptPosts.say(me);
    const retry = (): Promise<boolean> | undefined => toastList.value[0]?.failure?.onRetry();
    expect(await retry()).toBe(false);
    fetched.mockImplementation(async () => answers());
    expect(await retry()).toBe(true);
    fetched.mockClear();
    await keptPosts.send(me);
    expect(sent()).toEqual([]);
  });

  it("S11 NEW-7: one that had already failed, waiting for «Reintentar», is kept as well", async () => {
    vi.useFakeTimers();
    fetched.mockRejectedValue(new Error("offline"));
    charge();
    await vi.advanceTimersByTimeAsync(5000);
    keptPosts.keep(me);
    reopened();
    keptPosts.say(me);
    expect(texts()).toEqual([FAILED]);
    keptPosts.forgetAll(me);
    reopened();
    keptPosts.say(me);
    expect(texts()).toEqual([]);
  });

  it("S11 NEW-7: past the days the server knows its key it does not go by itself: it could be charged twice", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-16T15:00:00.000Z") });
    fetched.mockRejectedValue(new Error("offline"));
    charge();
    await leave();
    reopened();
    vi.setSystemTime(new Date("2026-12-24T15:00:00.000Z"));
    await keptPosts.send(me);
    keptPosts.say(me);
    expect([sent(), texts()]).toEqual([[], [FAILED]]);
  });

  it("S11 NEW-7: two kept go in the order they were done", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-16T15:00:00.000Z") });
    fetched.mockRejectedValue(new Error("offline"));
    charge();
    await leave();
    vi.setSystemTime(new Date("2026-12-16T15:01:00.000Z"));
    charge();
    await leave();
    const both = sent();
    expect(both).toHaveLength(2);
    reopened();
    await keptPosts.send(me);
    expect(sent()).toEqual(both);
  });

  it("an action that sends no JSON has nothing to keep", async () => {
    charge(() => Promise.reject(new Error("a file")));
    await leave();
    reopened();
    keptPosts.say(me);
    expect(texts()).toEqual([]);
  });
});
