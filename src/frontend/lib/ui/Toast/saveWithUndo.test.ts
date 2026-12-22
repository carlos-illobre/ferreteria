// A change saved at once with «Deshacer», which saves the value before it (RNF-08).
import { afterEach, describe, expect, it, vi } from "vitest";
import { lastToast } from "./lastToast";
import { saveWithUndo } from "./saveWithUndo";
import { toastList } from "./toastList";

afterEach(() => {
  toastList.value = [];
});

describe("saveWithUndo", () => {
  it("RNF-08: the new value is saved at once and the notice offers «Deshacer»", () => {
    const save = vi.fn<(value: number) => void>();
    saveWithUndo({
      text: "Ganancia en 35 %",
      undoneText: "Volvió el valor de antes",
      save,
      before: 30,
      after: 35,
    });
    expect(save.mock.calls).toEqual([[35]]);
    expect(lastToast()).toMatchObject({ text: "Ganancia en 35 %", undoneText: "Volvió el valor de antes" });
    lastToast()?.onUndo?.();
    expect(save.mock.calls).toEqual([[35], [30]]);
  });

  it("RNF-08: what it returns hides the notice", () => {
    const hide = saveWithUndo({ text: "Ganancia en 35 %", save: () => undefined, before: 30, after: 35 });
    hide();
    expect(toastList.value).toEqual([]);
  });
});
