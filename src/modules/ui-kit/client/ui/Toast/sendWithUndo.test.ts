// The operations with «Deshacer» sent 5 s later (ADR-0046): shown at once, discarded by «Deshacer», sent at once
// when the page is hidden, and kept in a notice that does not close by itself when they fail (ADR-0027 §3–4,
// RF-GE-05, RNF-08).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sendWithUndo, type SendWithUndo } from "./sendWithUndo";
import { toastList } from "./toastList";
import { toastSettings } from "./toastSettings";
import { waitingSends } from "./waitingSends";

// An invented failure the host calls «not confirmed» (ADR-0055 §2): the kit knows no HTTP client.
class Cancelled extends Error {}
toastSettings.isCancelled = (error) => error instanceof Cancelled;

const send = vi.fn<(key: string) => Promise<unknown>>();
const undo = vi.fn();
const charge: SendWithUndo = {
  toast: { text: "Venta cobrada", isOk: true },
  send,
  undo,
  failedText: "No se pudo guardar el cobro de $ 95.000",
  savedText: "Se guardó el cobro de $ 95.000",
};
const texts = (): string[] => toastList.value.map(({ text }) => text);
const last = (): (typeof toastList.value)[number] | undefined => toastList.value.at(-1);

beforeEach(() => {
  vi.useFakeTimers();
  send.mockResolvedValue({});
});
afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

describe("Deshacer (RNF-08, ADR-0027 §3)", () => {
  it("ADR-0027 §3: the result shows at once with «Deshacer», and nothing is sent before 5 s", async () => {
    sendWithUndo(charge);
    expect(texts()).toEqual(["Venta cobrada"]);
    expect(last()?.onUndo).toBeTypeOf("function");
    await vi.advanceTimersByTimeAsync(4999);
    expect(send).not.toHaveBeenCalled();
  });

  it("ADR-0027 §3: after 5 s it is sent once, with an Idempotency-Key, and nothing else shows", async () => {
    sendWithUndo(charge);
    await vi.advanceTimersByTimeAsync(5000);
    expect(send).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/^[0-9a-f-]{36}$/));
    expect(texts()).toEqual([]);
    expect(waitingSends.size).toBe(0);
  });

  it("ADR-0027 §3: «Deshacer» puts the screen back and the operation is never sent", async () => {
    sendWithUndo(charge);
    last()?.onUndo?.();
    expect(undo).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(send).not.toHaveBeenCalled();
    expect(waitingSends.size).toBe(0);
  });

  it("ADR-0027 §3: the page hidden sends it at once and takes away its «Deshacer»", async () => {
    sendWithUndo(charge);
    [...waitingSends].forEach(({ send: now }) => void now());
    expect(send).toHaveBeenCalledOnce();
    expect(texts()).toEqual([]);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(send).toHaveBeenCalledOnce();
  });
});

describe("no se pudo guardar (RF-GE-05)", () => {
  it("RF-GE-05: a failed send leaves a notice that does not close by itself, with «Reintentar»", async () => {
    send.mockRejectedValueOnce(new Error("offline"));
    sendWithUndo(charge);
    await vi.advanceTimersByTimeAsync(5000);
    expect(texts()).toEqual(["No se pudo guardar el cobro de $ 95.000"]);
    expect(last()?.failure).toMatchObject({ retriedText: "Se guardó el cobro de $ 95.000" });
    expect(last()?.failure?.isClosable).toBeUndefined();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(texts()).toHaveLength(1);
  });

  it("RF-GE-05: «Reintentar» sends it again with the same key, and says whether it was saved", async () => {
    send.mockRejectedValueOnce(new Error("offline")).mockRejectedValueOnce(new Error("offline"));
    sendWithUndo(charge);
    await vi.advanceTimersByTimeAsync(5000);
    const retry = last()?.failure?.onRetry;
    expect(await retry?.()).toBe(false);
    expect(await retry?.()).toBe(true);
    const keys = send.mock.calls.map(([key]) => key);
    expect(new Set(keys).size).toBe(1);
    expect(keys).toHaveLength(3);
  });

  it("RF-US-29: not confirming who acts puts the screen back, as «Deshacer», and says nothing", async () => {
    send.mockRejectedValueOnce(new Cancelled());
    sendWithUndo(charge);
    await vi.advanceTimersByTimeAsync(5000);
    expect(undo).toHaveBeenCalledOnce();
    expect(texts()).toEqual([]);
  });

  it("RF-US-29: «Reintentar» not confirmed leaves the notice as it is", async () => {
    send.mockRejectedValueOnce(new Error("offline")).mockRejectedValueOnce(new Cancelled());
    sendWithUndo(charge);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await last()?.failure?.onRetry()).toBe(false);
    expect(texts()).toEqual(["No se pudo guardar el cobro de $ 95.000"]);
    expect(undo).not.toHaveBeenCalled();
  });
});
