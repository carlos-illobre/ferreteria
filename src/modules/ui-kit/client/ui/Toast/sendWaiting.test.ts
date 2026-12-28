// RF-GE-05 RNF-08 ADR-0027 §3: what still waits for its «Deshacer» goes at once when the host asks (the person taps
// «Salir»: it must go before the session closes), and the host learns when every one is settled.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendWaiting } from "./sendWaiting";
import { sendWithUndo, type SendWithUndo } from "./sendWithUndo";
import { toastList } from "./toastList";
import { toastSettings } from "./toastSettings";
import { sendUnsaved, unsavedTexts } from "./sendUnsaved";
import { waitingSends } from "./waitingSends";

const operation = (name: string, send: (key: string) => Promise<unknown>): SendWithUndo => ({
  toast: { text: `Se anotó «${name}»`, isOk: true },
  send,
  undo: vi.fn(),
  failedText: `No se pudo guardar «${name}»`,
  savedText: `Se guardó «${name}»`,
});
const texts = (): string[] => toastList.value.map(({ text }) => text);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  toastList.value = [];
  waitingSends.clear();
});

describe("sendWaiting", () => {
  it("RNF-08 ADR-0027 §3: every operation that waits goes at once; it settles once they all answered", async () => {
    const water = vi.fn(async () => ({}));
    let answer = (): void => undefined;
    const gas = vi.fn(() => new Promise<unknown>((resolve) => (answer = () => resolve({}))));
    sendWithUndo(operation("Agua", water));
    sendWithUndo(operation("Gas", gas));
    let isSettled = false;
    const settled = sendWaiting().then(() => (isSettled = true));
    expect([water.mock.calls.length, gas.mock.calls.length, texts()]).toEqual([1, 1, []]);
    await vi.advanceTimersByTimeAsync(0);
    expect(isSettled).toBe(false);
    answer();
    await settled;
    await vi.advanceTimersByTimeAsync(10_000);
    expect([water.mock.calls.length, gas.mock.calls.length, waitingSends.size]).toEqual([1, 1, 0]);
  });

  it("RF-GE-05: one that fails says so with «Reintentar» before it settles: nothing is lost silently", async () => {
    sendWithUndo(operation("Agua", async () => Promise.reject(new Error("offline"))));
    await sendWaiting();
    expect(texts()).toEqual(["No se pudo guardar «Agua»"]);
  });

  it("S11 NEW-7: one already on its way is waited for too, and the host heard of it until it was saved", async () => {
    const holdWhile = vi.spyOn(toastSettings, "holdWhile");
    let answer = (): void => undefined;
    const send = vi.fn(() => new Promise<unknown>((resolve) => (answer = () => resolve({}))));
    sendWithUndo(operation("Gas", send));
    await vi.advanceTimersByTimeAsync(5000);
    let settled = 0;
    const count = (): void => void (settled += 1);
    const both = [sendWaiting().then(count), holdWhile.mock.calls[0]?.[0].then(count)];
    await vi.advanceTimersByTimeAsync(0);
    expect([settled, unsavedTexts()]).toEqual([0, ["No se pudo guardar «Gas»"]]);
    answer();
    await Promise.all(both);
    expect([settled, send.mock.calls.length, unsavedTexts()]).toEqual([2, 1, []]);
  });

  it("S11 NEW-7: leaving, what had failed is tried once more too: what is saved goes, the rest stays said", async () => {
    let hasNetwork = false;
    const send = vi.fn(async () => (hasNetwork ? {} : Promise.reject(new Error("offline"))));
    sendWithUndo(operation("Agua", send));
    await sendWaiting();
    sendWithUndo(operation("Gas", async () => Promise.reject(new Error("refused"))));
    hasNetwork = true;
    await sendUnsaved();
    expect(unsavedTexts()).toEqual(["No se pudo guardar «Gas»"]);
    await sendUnsaved();
    expect(unsavedTexts()).toEqual(["No se pudo guardar «Gas»"]);
    // The same key: the server does it once.
    expect(new Set(send.mock.calls.map(([key]: string[]) => key)).size).toBe(1);
  });

  it("ADR-0027 §3: with nothing waiting, it settles at once", async () => {
    await expect(sendWaiting()).resolves.toBeUndefined();
  });
});
