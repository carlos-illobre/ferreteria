// CU-24 part B (RF-TE-26 to RF-TE-28; P-25): the store of «Atajos de teclado»: finding an action, going back to the
// factory's keys and what fails to save.
import { h } from "preact";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { keyTable } from "@domain/Shortcuts/keyTable";
import type { Choice } from "@modules/shortcuts/shared/types";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import * as api from "./api";
import { fakeKeyboard } from "./fakeKeyboard";
import { ShortcutsContext } from "./ShortcutsContext";
import { actionOf, keysOf, saved, storeWith } from "./shortcutsTestStore";
import { useShortcuts } from "./useShortcuts";

vi.mock("./mocks/api", { spy: true });
vi.mock("@modules/shortcuts/client/captureKey", async () => ({
  captureKey: (await import("./fakeKeyboard")).fakeKeyboard.capture,
}));

const lastSaved = (): Choice[] | undefined => vi.mocked(api.saveShortcuts).mock.lastCall?.[0].choices;

beforeEach(async () => {
  await saved();
  vi.clearAllMocks();
});

describe("the list", () => {
  it("every piece of the screen reads the same store", () => {
    const store = storeWith();
    expect(runHook(useShortcuts, (inner) => h(ShortcutsContext.Provider, { value: store }, inner))).toBe(
      store,
    );
  });

  it("P-25: the whole app's first, the first screen open, and another by touching it", () => {
    const store = storeWith();
    expect(store.listed.value.slice(0, 2).map(({ name }) => name)).toEqual(["Toda la aplicación", "Vender"]);
    expect(store.opened.value?.name).toBe("Vender");
    store.open("orders");
    expect(store.opened.value?.name).toBe("Pedidos");
  });

  it("RF-TE-27: with only the whole app's, that one; with nothing, none", () => {
    expect(storeWith([], keyTable.slice(0, 1)).opened.value?.id).toBe("app");
    expect(storeWith([], []).opened.value).toBeNull();
  });

  it("P-25: how many the person changed in each screen, and which", () => {
    const store = storeWith([
      { action: "sell.charge", keys: "Alt+K" },
      { action: "sell.scan", keys: null },
    ]);
    expect(store.opened.value?.ownCount).toBe(2);
    expect(keysOf(store, "sell.charge", "sell.scan")).toEqual(["Alt+K", null]);
    expect([actionOf(store, "sell.charge").isOwn, actionOf(store, "sell.find").isOwn]).toEqual([true, false]);
  });

  it.each([
    ["cobrar", ["sell.charge", "customer.charge"]],
    ["  COMO sale ", ["sell.totalWhy"]],
    ["alt + z", ["app.undo"]],
    ["z", ["app.undo"]],
    ["alt 0", ["app.menu"]],
    ["nada así", []],
  ])("RF-TE-26: the search finds «%s» by its name or by its key", (query, ids) => {
    const store = storeWith();
    store.search(query);
    expect(store.listed.value.flatMap(({ actions }) => actions.map(({ id }) => id))).toEqual(ids);
    expect(store.opened.value === null).toBe(ids.length === 0);
  });

  it("RF-TE-26: «alt +», still being written, finds whatever has a key", () => {
    const store = storeWith();
    store.search("alt +");
    expect(store.opened.value?.actions).toHaveLength(8);
  });
});

describe("back to how it comes", () => {
  it("RF-TE-26: one: whoever has its key gives it back, with «Deshacer»", () => {
    const swapped = [
      { action: "sell.quantity", keys: "Alt+G" },
      { action: "sell.payment", keys: "Alt+N" },
    ];
    const store = storeWith(swapped);
    store.reset(actionOf(store, "sell.quantity"));
    expect(store.choices.value).toEqual([]);
    expect(lastToast()?.text).toBe("«Cantidad del renglón» ahora es Alt + N");
    lastToast()?.onUndo?.();
    expect(store.choices.value).toEqual(swapped);
  });

  it("RF-TE-26: one that comes without a key", async () => {
    const store = storeWith([{ action: "sell.totalWhy", keys: "Alt+K" }]);
    store.reset(actionOf(store, "sell.totalWhy"));
    expect(lastToast()?.text).toBe("«Cómo sale el total» quedó sin tecla");
    await vi.waitFor(() => expect(lastSaved()).toEqual([]));
  });

  it("RF-US-31: «Deshacer» once the person left brings nothing back", async () => {
    whoIsIn.value = "one";
    const store = storeWith([{ action: "sell.charge", keys: "Alt+K" }]);
    store.resetAll();
    whoIsIn.value = null;
    await saved();
    vi.mocked(api.saveShortcuts).mockClear();
    lastToast()?.onUndo?.();
    await saved();
    expect(store.choices.value).toEqual([]);
    expect(api.saveShortcuts).not.toHaveBeenCalled();
  });

  it("RF-TE-26: all together", () => {
    const store = storeWith([{ action: "sell.charge", keys: "Alt+K" }]);
    store.resetAll();
    expect(store.choices.value).toEqual([]);
    expect(lastToast()?.text).toBe("Todos los atajos volvieron a como vienen");
  });
});

it("RF-GE-02: a change that could not be saved stays on screen, with «Reintentar», which saves what there is now", async () => {
  vi.mocked(api.saveShortcuts).mockRejectedValueOnce(httpFailure("offline"));
  const store = storeWith();
  store.askKey(actionOf(store, "sell.charge"));
  fakeKeyboard.press("Alt+Y");
  await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudieron guardar tus atajos"));
  expect(keysOf(store, "sell.charge")).toEqual(["Alt+Y"]);
  store.askKey(actionOf(store, "sell.scan"));
  fakeKeyboard.press("Alt+J");
  await vi.waitFor(() => expect(lastSaved()).toHaveLength(2));
});
