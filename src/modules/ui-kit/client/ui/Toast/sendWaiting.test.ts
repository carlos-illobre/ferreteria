// RF-GE-05 RNF-08 ADR-0027 §3: what still waits for its «Deshacer» goes at once when the host asks (the person taps
// «Salir»: it must go before the session closes), and the host learns when every one is settled.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendWaiting } from "./sendWaiting";
import { sendWithUndo, type SendWithUndo } from "./sendWithUndo";
import { toastList } from "./toastList";
import { toastSettings } from "./toastSettings";
import { unsaved } from "./sendUnsaved";
import { waitingSends } from "./waitingSends";

const operation = (name: string, send: (key: string) => Promise<unknown>): SendWithUndo => ({
  toast: { text: `Se anotó «${name}»`, isOk: true },
  send,
  undo: vi.fn(),
  failedText: `No se pudo guardar «${name}»`,
  savedText: `Se guardó «${name}»`,
});
const unsavedNow = (): string[] => unsaved().map(({ text }) => text);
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
    expect([settled, unsavedNow()]).toEqual([0, ["No se pudo guardar «Gas»"]]);
    answer();
    await Promise.all(both);
    expect([settled, send.mock.calls.length, unsavedNow()]).toEqual([2, 1, []]);
  });

  it("ADR-0027 §3: with nothing waiting, it settles at once", async () => {
    await expect(sendWaiting()).resolves.toBeUndefined();
  });
});
