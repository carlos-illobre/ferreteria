// CU-24 part B, «Flujo — cambiar un atajo» (RF-TE-25, RF-TE-26; P-25): the new key of an action, and changing places with
// whoever has it.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Choice } from "@modules/shortcuts/shared/types";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { fakeKeyboard } from "./fakeKeyboard";
import { problemText } from "./problemText";
import type { ShortcutsStore } from "./ShortcutsContext";
import { actionOf, keysOf, saved, storeWith } from "./shortcutsTestStore";

vi.mock("./mocks/api", { spy: true });
vi.mock("@modules/shortcuts/client/captureKey", async () => ({
  captureKey: (await import("./fakeKeyboard")).fakeKeyboard.capture,
}));

const problemOf = (store: ShortcutsStore): string | null => {
  const problem = store.waiting.value?.problem;
  return problem ? problemText(problem) : null;
};
const lastSaved = (): Choice[] | undefined => vi.mocked(api.saveShortcuts).mock.lastCall?.[0].choices;

beforeEach(async () => {
  await saved();
  vi.clearAllMocks();
});

describe("a new key", () => {
  it("RF-TE-26: it stays at once, without «Guardar», and «Deshacer» puts back the one before", async () => {
    const store = storeWith();
    store.askKey(actionOf(store, "sell.charge"));
    expect(store.waiting.value).toMatchObject({ action: { id: "sell.charge" }, problem: null });
    fakeKeyboard.press("Alt+Y");
    expect(store.waiting.value).toBeNull();
    expect(keysOf(store, "sell.charge")).toEqual(["Alt+Y"]);
    await vi.waitFor(() => expect(lastSaved()).toEqual([{ action: "sell.charge", keys: "Alt+Y" }]));
    expect(lastToast()?.text).toBe("«Cobrar» ahora es Alt + Y");
    lastToast()?.onUndo?.();
    expect(keysOf(store, "sell.charge")).toEqual(["Alt+P"]);
    await vi.waitFor(() => expect(lastSaved()).toEqual([]));
  });

  it("RF-TE-26: «Deshacer» is only of the last change: undoing it does not take others with it", () => {
    toastList.value = [];
    const store = storeWith();
    for (const [id, keys] of [
      ["sell.charge", "Alt+Y"],
      ["sell.scan", "Alt+J"],
    ] as const) {
      store.askKey(actionOf(store, id));
      fakeKeyboard.press(keys);
    }
    expect(toastList.value.map(({ text }) => text)).toEqual(["«Escanear» ahora es Alt + J"]);
    lastToast()?.onUndo?.();
    expect(keysOf(store, "sell.charge", "sell.scan")).toEqual(["Alt+Y", "Alt+S"]);
  });

  it.each([
    ["Esc", () => fakeKeyboard.press("Escape")],
    ["«Cancelar»", (store: ShortcutsStore) => store.cancel()],
    ["opening another screen", (store: ShortcutsStore) => store.open("lists")],
    ["searching", (store: ShortcutsStore) => store.search("c")],
  ])("RF-TE-26: %s leaves it as it was", async (_, leave) => {
    const store = storeWith();
    store.askKey(actionOf(store, "sell.charge"));
    leave(store);
    expect(store.waiting.value).toBeNull();
    fakeKeyboard.press("Alt+Y");
    await saved();
    expect(api.saveShortcuts).not.toHaveBeenCalled();
  });

  it.each([
    ["Alt+D", "Alt + D la usa el navegador; elegí otra."],
    ["Tab", "Esa tecla es para moverse."],
    ["K", "Usá Alt y una letra."],
  ])("RF-TE-26: %s cannot be used: it says why and goes on waiting", async (keys, text) => {
    const store = storeWith();
    store.askKey(actionOf(store, "sell.charge"));
    fakeKeyboard.press(keys);
    expect(problemOf(store)).toBe(text);
    expect(fakeKeyboard.isForPage("Enter")).toBe(false);
    store.swap();
    await saved();
    expect(api.saveShortcuts).not.toHaveBeenCalled();
    fakeKeyboard.press("Alt+Y");
    expect(keysOf(store, "sell.charge")).toEqual(["Alt+Y"]);
  });
});

describe("a key of another action", () => {
  it("RF-TE-26: it says which and offers to change places, also with the keyboard", async () => {
    const store = storeWith();
    store.askKey(actionOf(store, "sell.quantity"));
    fakeKeyboard.press("Alt+G");
    expect(problemOf(store)).toBe("Alt + G ya es «Cómo paga».");
    expect([fakeKeyboard.isForPage("Enter"), fakeKeyboard.isForPage("Alt+Y")]).toEqual([true, false]);
    store.swap();
    expect(keysOf(store, "sell.quantity", "sell.payment")).toEqual(["Alt+G", "Alt+N"]);
    expect(lastToast()?.text).toBe("Las dos teclas cambiaron de lugar");
    expect(store.waiting.value).toBeNull();
    store.swap();
    await saved();
    expect(api.saveShortcuts).toHaveBeenCalledTimes(1);
  });

  it("an action without a key has none to give: it says the other is left without one", () => {
    const store = storeWith();
    store.askKey(actionOf(store, "sell.totalWhy"));
    fakeKeyboard.press("Alt+G");
    expect(problemOf(store)).toBe("Alt + G ya es «Cómo paga». Si la usás acá, queda sin tecla.");
    store.swap();
    expect(keysOf(store, "sell.totalWhy", "sell.payment")).toEqual(["Alt+G", null]);
    expect(lastToast()?.text).toBe("«Cómo sale el total» ahora es Alt + G");
  });

  it("RF-TE-25: one for the whole app changes places in every screen that has it", () => {
    const store = storeWith();
    store.askKey(actionOf(store, "app.amounts"));
    fakeKeyboard.press("Alt+B");
    expect(problemOf(store)).toBe("Alt + B ya es «Buscar».");
    fakeKeyboard.press("Alt+P");
    expect(problemOf(store)).toBe("Alt + P ya es «Cobrar» y otras acciones.");
    store.swap();
    expect(keysOf(store, "app.amounts", "sell.charge", "orders.new")).toEqual(["Alt+P", "Alt+I", "Alt+I"]);
    expect(lastToast()?.text).toBe("«Ocultar o mostrar los importes» ahora es Alt + P");
  });
});
