// docs/ux/lineamientos.md «Estilo»: Esc closes the open window or sheet; with one open over another (a calendar over a
// dialog), only the one on top.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LayerOptions } from "./useLayer";

const page = vi.hoisted(() => {
  const keys: ((event: { key: string; preventDefault: () => void }) => void)[] = [];
  vi.stubGlobal("document", {
    addEventListener: (_name: string, onKey: (typeof keys)[number]) => keys.push(onKey),
  });
  return { keys };
});

const { useLayer } = await import("./useLayer");

const press = (key: string): boolean => {
  let isPrevented = false;
  page.keys.forEach((onKey) => onKey({ key, preventDefault: () => (isPrevented = true) }));
  return isPrevented;
};

const open = (
  onClose: () => void,
  options: LayerOptions = {},
): { update: (next: () => void) => void; close: () => void } => {
  const parent = {} as Element;
  const Layer = ({ onClose: close }: { onClose: () => void }): null => {
    useLayer(close, options);
    return null;
  };
  act(() => render(h(Layer, { onClose }), parent));
  return {
    update: (next) => act(() => render(h(Layer, { onClose: next }), parent)),
    close: () => act(() => render(null, parent)),
  };
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("useLayer", () => {
  it("lineamientos «Estilo»: Esc closes only the layer on top, then the one below", () => {
    const closeDialog = vi.fn();
    const closeCalendar = vi.fn();
    const dialog = open(closeDialog);
    const calendar = open(closeCalendar);
    expect(press("Escape")).toBe(true);
    expect([closeCalendar.mock.calls.length, closeDialog.mock.calls.length]).toEqual([1, 0]);
    calendar.close();
    press("Escape");
    expect(closeDialog).toHaveBeenCalledOnce();
    dialog.close();
  });

  it("lineamientos «Estilo»: Esc closes with what the layer says now, not when it opened", () => {
    const first = vi.fn();
    const now = vi.fn();
    const layer = open(first);
    layer.update(now);
    press("Escape");
    expect([first.mock.calls.length, now.mock.calls.length]).toEqual([0, 1]);
    layer.close();
  });

  it("lineamientos «Estilo»: another key, or Esc with nothing open, does nothing", () => {
    const onClose = vi.fn();
    const layer = open(onClose);
    expect(press("Enter")).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
    layer.close();
    expect(press("Escape")).toBe(false);
  });

  it("S11 UI-11b: under a gate Esc closes nothing, nor a window that opened after it", () => {
    const [onGate, onLate] = [vi.fn(), vi.fn()];
    const gate = open(onGate, { isGate: true });
    const late = open(onLate);
    press("Escape");
    expect([onGate.mock.calls.length, onLate.mock.calls.length]).toEqual([1, 0]);
    gate.close();
    press("Escape");
    expect(onLate).toHaveBeenCalledTimes(1);
    late.close();
  });

  it("RF-RS-74: what is private closes when a gate comes (an expired session), and nothing else does", () => {
    const [onSheet, onDialog, onGate] = [vi.fn(), vi.fn(), vi.fn()];
    const sheet = open(onSheet, { isClosedByGate: true });
    const dialog = open(onDialog);
    expect(onSheet).not.toHaveBeenCalled();
    const gate = open(onGate, { isGate: true });
    const calls = [onSheet, onDialog, onGate].map(({ mock }) => mock.calls.length);
    expect(calls).toEqual([1, 0, 0]);
    for (const layer of [gate, dialog, sheet]) layer.close();
  });
});
