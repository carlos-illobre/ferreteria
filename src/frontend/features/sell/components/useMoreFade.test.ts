// The payment card's body fades at the edge with more content (lineamientos «Cobrar»): below while there is more
// below, above once scrolled; again on scroll, resize and every change inside.
import { h, render } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useMoreFade } from "./useMoreFade";

const classes = { below: "isMore", above: "isScrolled" };
const box = { scrollTop: 0, clientHeight: 100, scrollHeight: 300 };

const fakeBox = () => {
  const listeners = new Map<string, () => void>();
  const shown = new Set<string>();
  const el = {
    ...box,
    classList: { toggle: (name: string, isOn: boolean) => (isOn ? shown.add(name) : shown.delete(name)) },
    addEventListener: (name: string, listener: () => void) => listeners.set(name, listener),
    removeEventListener: (name: string) => listeners.delete(name),
  };
  return { el, listeners, shown };
};

const mount = (el: unknown): (() => void) => {
  const container = {} as Element;
  const Probe = (): null => {
    useMoreFade(classes).current = el as HTMLElement;
    return null;
  };
  render(h(Probe, null), container);
  return () => render(null, container);
};

let observed: (() => void) | null = null;
const disconnect = vi.fn();
const windowListeners = new Map<string, () => void>();

beforeEach(() => {
  observed = null;
  vi.useFakeTimers();
  vi.stubGlobal(
    "MutationObserver",
    class {
      constructor(update: () => void) {
        observed = update;
      }
      observe(): void {}
      disconnect = disconnect;
    },
  );
  vi.stubGlobal("window", {
    addEventListener: (name: string, listener: () => void) => windowListeners.set(name, listener),
    removeEventListener: (name: string) => windowListeners.delete(name),
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useMoreFade", () => {
  it("lineamientos «Cobrar»: more below fades the bottom; scrolled, the top; until it closes", async () => {
    const { el, listeners, shown } = fakeBox();
    const unmount = mount(el);
    await vi.advanceTimersByTimeAsync(100);
    expect([...shown]).toEqual(["isMore"]);
    el.scrollTop = 200;
    listeners.get("scroll")?.();
    expect([...shown]).toEqual(["isScrolled"]);
    el.scrollHeight = 250;
    observed?.();
    windowListeners.get("resize")?.();
    expect([...shown]).toEqual(["isScrolled"]);
    unmount();
    await vi.advanceTimersByTimeAsync(100);
    expect(disconnect).toHaveBeenCalledOnce();
    expect([listeners.size, windowListeners.size]).toEqual([0, 0]);
  });

  it("lineamientos «Cobrar»: with nothing drawn yet, it waits", async () => {
    const unmount = mount(null);
    await vi.advanceTimersByTimeAsync(100);
    expect(observed).toBeNull();
    unmount();
  });
});
