// RF-US-10 RNF-29 ADR-0027 §3: what still waits for its «Deshacer» when another account comes in, or the account is
// taken away, was the one before's: it is never sent, in nobody's name, and its «Deshacer» goes.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dropWaiting } from "./dropWaiting";
import { sendWithUndo } from "./sendWithUndo";
import { toastList } from "./toastList";
import { waitingSends } from "./waitingSends";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  toastList.value = [];
  waitingSends.clear();
});

describe("dropWaiting", () => {
  it("RF-US-10: nothing that waited is ever sent, the screen is not touched and no «Deshacer» is left", async () => {
    const send = vi.fn(async () => ({}));
    const undo = vi.fn();
    sendWithUndo({
      toast: { text: "Se anotó «Agua»", isOk: true },
      send,
      undo,
      failedText: "No se pudo guardar «Agua»",
      savedText: "Se guardó «Agua»",
    });
    dropWaiting();
    await vi.advanceTimersByTimeAsync(10_000);
    expect([send.mock.calls.length, undo.mock.calls.length, toastList.value, waitingSends.size]).toEqual([
      0,
      0,
      [],
      0,
    ]);
  });
});
