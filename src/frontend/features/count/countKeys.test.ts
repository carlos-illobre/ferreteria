// The computer's keys in Inventario (CU-11, RF-IN-04, RNF-08): they type the count as the keypad does and Enter
// saves it, unless a window or a field has them. Vitest runs in Node: the page is a made-up document.
import { h, render } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CountStore } from "./CountContext";
import { found, loaded, type } from "./countTestStore";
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

const preventDefault = vi.fn();
const press = (key: string, on: string | null = null, modifiers: Partial<KeyboardEvent> = {}): void => {
  const target = { closest: (selector: string) => (on !== null && selector.includes(on) ? {} : null) };
  const event = { key, target, ctrlKey: false, metaKey: false, altKey: false, preventDefault, ...modifiers };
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

  it("RF-TE-11: a key that writes the count is used, so the search box does not take it; a letter is not", async () => {
    const store = await loaded();
    store.open(found(store, "p7"));
    await mounted(store);
    preventDefault.mockClear();
    press("x");
    expect(preventDefault).not.toHaveBeenCalled();
    press("8");
    expect(preventDefault).toHaveBeenCalledOnce();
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

  it("RF-TE-14: a code a barcode reader types leaves the count as it was; a person's digits stay", async () => {
    const store = await loaded();
    store.open(found(store, "p7"));
    await mounted(store);
    const typeAt = (keys: string, from: number, every: number): void =>
      [...keys].forEach((key, at) => press(key, null, { timeStamp: from + at * every }));
    typeAt("84", 1000, 45);
    typeAt("7791234567890", 2000, 4);
    expect(store.typed.value).toBe("84");
    typeAt("5", 3000, 0);
    expect(store.typed.value).toBe("845");
    // On a count just saved, it is not a new one.
    store.save();
    typeAt("7791234567890", 3500, 4);
    expect([store.typed.value, store.isPadSaved.value]).toEqual(["845", true]);
    type(store, ["8", "4", "5"]);
    // A digit held down is a person's too.
    [0, 1, 2].forEach((at) => press("1", null, { timeStamp: 4000 + at * 30, repeat: at > 0 }));
    expect(store.typed.value).toBe("845111");
  });
});
