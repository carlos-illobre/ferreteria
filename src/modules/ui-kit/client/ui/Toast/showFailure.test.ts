// A save that failed (RF-GE-02, RF-GE-05): its notice does not go away by itself; it stays, even on another screen,
// until «Reintentar» works or it is closed.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { showFailure } from "./showFailure";
import { showToast } from "./showToast";
import { toastList } from "./toastList";

const onRetry = async (): Promise<boolean> => true;
const texts = (): string[] => toastList.value.map(({ text }) => text);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  toastList.value = [];
});

describe("showFailure", () => {
  it("RF-GE-05: the notice does not close by itself and carries its «Reintentar»", () => {
    showFailure({
      text: "No se pudo guardar el cobro de $ 95.000",
      retriedText: "Se guardó el cobro",
      onRetry,
    });
    vi.advanceTimersByTime(60_000);
    expect(toastList.value).toEqual([
      {
        id: expect.any(Number),
        text: "No se pudo guardar el cobro de $ 95.000",
        // Where it was done (S5 UI-1): the host says it; by default, nowhere in particular.
        failure: { retriedText: "Se guardó el cobro", onRetry: expect.any(Function), place: "" },
      },
    ]);
  });

  it("RF-GE-02: closing it takes away only that notice, never another one", () => {
    showToast({ text: "Se guardó el precio" });
    const close = showFailure({
      text: "No se pudo guardar",
      retriedText: "Se guardó",
      onRetry,
      isClosable: true,
    });
    showFailure({ text: "No se pudo guardar el pedido", retriedText: "Se guardó el pedido", onRetry });
    const ids = toastList.value.map(({ id }) => id);
    expect(new Set(ids).size).toBe(3);
    close();
    expect(texts()).toEqual(["Se guardó el precio", "No se pudo guardar el pedido"]);
  });
});
