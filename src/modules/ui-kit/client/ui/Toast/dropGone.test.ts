// RF-GE-05 RF-US-24 (S5 UI-1): when the person can no longer open a screen (a permission taken away), what still waits
// there for its «Deshacer», and what failed there and waits for «Reintentar», goes unsent: the server would refuse it
// and take it for a request the screen never offers. What belongs to another screen stays. The host learns how many
// went, to say so.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dropGone } from "./dropGone";
import { saveOrRetry } from "./saveOrRetry";
import { sendWithUndo } from "./sendWithUndo";
import { showFailure } from "./showFailure";
import { toastList } from "./toastList";
import { toastSettings } from "./toastSettings";
import { waitingSends } from "./waitingSends";

let place = "anomalies";
const send = vi.fn(async () => ({}));
const resolution = (name: string): Parameters<typeof sendWithUndo>[0] => ({
  toast: { text: `Se resolvió «${name}»`, isOk: true },
  send,
  undo: vi.fn(),
  failedText: `No se pudo guardar «${name}»`,
  savedText: `Se guardó «${name}»`,
});
const texts = (): string[] => toastList.value.map(({ text }) => text);

beforeEach(() => {
  vi.useFakeTimers();
  toastSettings.placeOf = () => place;
});
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
  toastSettings.placeOf = () => "";
  place = "anomalies";
});

describe("dropGone", () => {
  it("S5 UI-1: what waits on a screen the person can no longer open is never sent; elsewhere it still goes", async () => {
    sendWithUndo(resolution("Precio cambiado"));
    place = "expenses";
    sendWithUndo(resolution("Agua"));
    expect(dropGone((at) => at === "anomalies")).toBe(1);
    await vi.advanceTimersByTimeAsync(5000);
    expect(send).toHaveBeenCalledOnce();
    expect(texts()).toEqual([]);
  });

  it("S5 UI-1: a failure of that screen goes with its «Reintentar», also when it failed after leaving it", async () => {
    send.mockRejectedValueOnce(new Error("offline"));
    sendWithUndo(resolution("Precio cambiado"));
    place = "expenses";
    await vi.advanceTimersByTimeAsync(5000);
    await saveOrRetry(async () => Promise.reject(new Error("offline")), {
      text: "No se pudo guardar «Agua»",
      retriedText: "Se guardó",
    });
    showFailure({ text: "No se pudo mandar el reporte", retriedText: "Se mandó", onRetry: async () => true });
    expect(dropGone((at) => at === "anomalies")).toBe(1);
    expect(texts()).toEqual(["No se pudo guardar «Agua»", "No se pudo mandar el reporte"]);
  });

  it("S5 UI-1: nothing gone, nothing changes", () => {
    sendWithUndo(resolution("Agua"));
    expect(dropGone(() => false)).toBe(0);
    expect(waitingSends.size).toBe(1);
  });

  it("S5 UI-1: a failure that says no place is nowhere in particular", () => {
    toastList.value = [
      { id: 1, text: "No se pudo", failure: { retriedText: "Se guardó", onRetry: async () => true } },
    ];
    expect(dropGone((at) => at === "")).toBe(1);
    expect(toastList.value).toEqual([]);
  });
});
