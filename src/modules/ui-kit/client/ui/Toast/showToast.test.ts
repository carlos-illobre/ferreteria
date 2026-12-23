// The short notices at the bottom (RNF-08): a plain one goes away by itself, one with «Deshacer» or another button
// stays a bit longer, and whoever showed it can hide it at once.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lastToast } from "./lastToast";
import { showToast } from "./showToast";
import { toastList } from "./toastList";

const texts = (): string[] => toastList.value.map(({ text }) => text);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  toastList.value = [];
});

describe("showToast", () => {
  it("RNF-08: a plain notice shows at the bottom and goes away by itself after 3.2 s", () => {
    showToast({ text: "Se guardó el precio", isOk: true });
    expect(lastToast()).toMatchObject({ text: "Se guardó el precio", isOk: true });
    vi.advanceTimersByTime(3199);
    expect(texts()).toEqual(["Se guardó el precio"]);
    vi.advanceTimersByTime(1);
    expect(texts()).toEqual([]);
  });

  it("RNF-08: with «Deshacer» it stays 5 s, the time there is to undo", () => {
    showToast({ text: "Venta anulada", onUndo: () => undefined });
    vi.advanceTimersByTime(4999);
    expect(texts()).toEqual(["Venta anulada"]);
    vi.advanceTimersByTime(1);
    expect(texts()).toEqual([]);
  });

  it("RNF-08: with another button («Ver») it also stays 5 s", () => {
    showToast({ text: "Pedido creado", action: { label: "Ver", onClick: () => undefined } });
    vi.advanceTimersByTime(4999);
    expect(texts()).toEqual(["Pedido creado"]);
    vi.advanceTimersByTime(1);
    expect(texts()).toEqual([]);
  });

  it("RNF-08: each notice has its own id, oldest first, and hiding one leaves the others", () => {
    const hideFirst = showToast({ text: "Primero" });
    showToast({ text: "Segundo" });
    const [first, second] = toastList.value;
    expect(first?.id).not.toBe(second?.id);
    hideFirst();
    expect(texts()).toEqual(["Segundo"]);
    vi.advanceTimersByTime(3200);
    expect(texts()).toEqual([]);
  });
});
