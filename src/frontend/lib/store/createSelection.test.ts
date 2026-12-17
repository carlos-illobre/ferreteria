// A list with its detail (ADR-0046): what is open on the computer's side card and the phone's page (CU-03,
// CU-17 and Productos use it).
import { signal } from "@preact/signals";
import { describe, expect, it } from "vitest";
import { createSelection } from "./createSelection";

const items = signal([{ id: "a" }, { id: "b" }]);

describe("createSelection", () => {
  it("CU-17: the one open is shown; nothing on the phone's page yet", () => {
    const selection = createSelection(items, "b");
    expect(selection.opened.value).toEqual({ id: "b" });
    expect(selection.pageId.value).toBeNull();
  });

  it("CU-17: one not in the list (filtered out) shows the first; an empty list, none", () => {
    const shown = signal([{ id: "a" }]);
    const selection = createSelection(shown, "b");
    expect(selection.opened.value).toEqual({ id: "a" });
    shown.value = [];
    expect(selection.opened.value).toBeNull();
  });

  it("ADR-0008: a signal the screen keeps is the one used, so the open one outlives the screen", () => {
    const kept = signal<string | null>("a");
    const selection = createSelection(items, kept);
    expect(selection.openId).toBe(kept);
    kept.value = "b";
    expect(selection.opened.value).toEqual({ id: "b" });
  });
});
