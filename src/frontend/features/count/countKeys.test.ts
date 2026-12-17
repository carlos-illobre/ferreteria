// The computer's keys in Inventario (CU-11, RF-IN-04, RNF-08): they type the count as the keypad does and Enter
// saves it, unless a window or a field has them. Vitest runs in Node: the page is a made-up document.
import { h, render } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CountStore } from "./CountContext";
import { found, loaded } from "./countTestStore";
import { useCountKeys } from "./useCountKeys";

vi.mock("./mocks/api", { spy: true });

type Listener = (event: KeyboardEvent) => void;
const listeners = new Set<Listener>();
let openDialog: object | null = null;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("document", {
    addEventListener: (_: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_: string, listener: Listener) => listeners.delete(listener),
    querySelector: () => openDialog,
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  openDialog = null;
  listeners.clear();
});

// The screen with its keys; what it returns takes the screen away.
const mounted = async (count: CountStore | null, isPhone = false): Promise<() => void> => {
  const page = {} as Element;
  const Screen = (): null => {
    useCountKeys(count, isPhone);
    return null;
  };
  render(h(Screen, null), page);
  // Preact runs effects after the paint.
  await vi.advanceTimersByTimeAsync(200);
  return () => render(null, page);
};

const press = (key: string, on: string | null = null, modifiers: Partial<KeyboardEvent> = {}): void => {
  const target = { closest: (selector: string) => (on !== null && selector.includes(on) ? {} : null) };
  const event = { key, target, ctrlKey: false, metaKey: false, altKey: false, ...modifiers };
  for (const listener of listeners) listener(event as unknown as KeyboardEvent);
};

describe("the computer's keys (RNF-08)", () => {
  it("RF-IN-04: digits, the comma or point and Backspace type the count; other keys do nothing", async () => {
    const store = await loaded();
    store.open(found(store, "p7"));
    await mounted(store);
    ["8", "4", ".", "5", "x", "Backspace", ","].forEach((key) => press(key));
    expect(store.typed.value).toBe("84,");
  });

  it("RNF-08: Enter saves the count; on a button it is that button's", async () => {
    const store = await loaded();
    const save = vi.spyOn(store, "save");
    await mounted(store);
    press("Enter", "button");
    expect(save).not.toHaveBeenCalled();
    press("Enter");
    expect(save).toHaveBeenCalledOnce();
  });

  it("RNF-08: a shortcut, a field, an open window or the camera keep the keys", async () => {
    const store = await loaded();
    await mounted(store);
    press("1", null, { ctrlKey: true });
    press("2", "input");
    store.isScanning.value = true;
    press("3");
    store.isScanning.value = false;
    openDialog = {};
    press("4");
    expect(store.typed.value).toBe("");
  });

  it("RNF-08: not on the phone nor before loading; leaving the screen lets the keys go", async () => {
    const store = await loaded();
    await mounted(store, true);
    await mounted(null);
    expect(listeners.size).toBe(0);
    const leave = await mounted(store);
    expect(listeners.size).toBe(1);
    leave();
    // Preact lets an effect go after the paint too.
    await vi.advanceTimersByTimeAsync(200);
    expect(listeners.size).toBe(0);
  });
});
