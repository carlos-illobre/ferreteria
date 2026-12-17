// The sample phone of the computer's Ingreso (lineamientos «Ingreso en la computadora» [SI]): it sells by itself,
// touching the real Vender in its frame as a seller would, round after round, until it is stopped.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runSellDemo } from "./runSellDemo";

interface FakeButton {
  textContent: string | null;
  click: ReturnType<typeof vi.fn>;
}

// The frame's Vender: buttons by selector, the finder's input and what was typed.
const fakeVender = (hasInput = true): { frame: HTMLIFrameElement; typed: string[]; clicked: string[] } => {
  const typed: string[] = [];
  const clicked: string[] = [];
  const button = (selector: string, text: string | null): FakeButton => ({
    textContent: text,
    click: vi.fn(() => clicked.push(`${selector} ${text}`)),
  });
  const buttons: Record<string, FakeButton[]> = {
    '[role="option"]': [button("option", "Llave")],
    '[aria-label="Más"]': [button("more", null)],
    button: [button("button", null), button("button", " Cobrar ")],
    '[role="radio"]': [
      button("radio", "Efectivo $"),
      button("radio", "Mercado Pago"),
      button("radio", "Débito"),
    ],
    '[role="dialog"] button': [button("dialog", "Cobrar $ 1.500")],
  };
  const input = { value: "", dispatchEvent: () => typed.push(input.value) };
  const doc = {
    querySelectorAll: (selector: string) => buttons[selector] ?? [],
    querySelector: () => (hasInput ? input : null),
    defaultView: { Event },
  };
  return { frame: { contentDocument: doc } as unknown as HTMLIFrameElement, typed, clicked };
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("the sample sale", () => {
  it("lineamientos: charges the sale on screen, then puts new ones together letter by letter", async () => {
    const vender = fakeVender();
    const stop = new AbortController();
    void runSellDemo(vender.frame, stop.signal);
    await vi.advanceTimersByTimeAsync(4000);
    expect(vender.clicked).toEqual(["button  Cobrar ", "radio Efectivo $", "dialog Cobrar $ 1.500"]);
    await vi.advanceTimersByTimeAsync(4000);
    expect(vender.typed.slice(0, 5)).toEqual(["l", "ll", "lla", "llav", "llave"]);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(vender.clicked).toContain("radio Mercado Pago");
    expect(vender.clicked).toContain("radio Débito");
    expect(vender.clicked).toContain("more null");
    stop.abort();
    const done = vender.clicked.length;
    await vi.advanceTimersByTimeAsync(60_000);
    expect(vender.clicked.length).toBe(done);
  });

  it("lineamientos: stopped in a pause, it does nothing more", async () => {
    const vender = fakeVender();
    const stop = new AbortController();
    const running = runSellDemo(vender.frame, stop.signal);
    await vi.advanceTimersByTimeAsync(5000);
    stop.abort();
    await vi.advanceTimersByTimeAsync(1000);
    await running;
    expect(vender.typed).toEqual([]);
  });

  it("lineamientos: a frame without the finder, or no longer loaded, is left alone", async () => {
    const vender = fakeVender(false);
    const stop = new AbortController();
    void runSellDemo(vender.frame, stop.signal);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(vender.typed).toEqual([]);
    const gone = { contentDocument: null } as HTMLIFrameElement;
    void runSellDemo(gone, stop.signal);
    stop.abort();
    await vi.advanceTimersByTimeAsync(10_000);
  });
});
