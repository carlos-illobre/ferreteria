// RNF-29 CU-01 (S4 UI-17): «Salir» in one tab of the browser closes the session of all of them (the cookie is one):
// the other tabs hear it at once and leave too, so none keeps showing what the person saw (Actividad: names, emails,
// addresses). The tab that left hears nothing of its own; another build on the same site (a branch) neither.
import { afterEach, describe, expect, it, vi } from "vitest";
import { signedOutElsewhere } from "./signedOutElsewhere";

const stops: (() => void)[] = [];
afterEach(() => stops.splice(0).forEach((stop) => stop()));

const heard = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 20));

describe("signedOutElsewhere", () => {
  it("S4 UI-17: the other tabs of this build leave; the one that left, and another build, do not", async () => {
    const [here, there, branch] = [vi.fn(), vi.fn(), vi.fn()];
    const told = vi.fn();
    const tab = signedOutElsewhere("/", { leave: here, unsaved: told });
    const other = signedOutElsewhere("/", { leave: there, unsaved: vi.fn() });
    const elsewhere = signedOutElsewhere("/ramas/x/", { leave: branch, unsaved: vi.fn() });
    stops.push(tab.stop, other.stop, elsewhere.stop);
    tab.tell();
    await heard();
    expect([here.mock.calls.length, there.mock.calls.length, branch.mock.calls.length]).toEqual([0, 1, 0]);
    // S11 NEW-7: each says back what it could not save.
    other.tellUnsaved([]);
    other.tellUnsaved(["No se pudo guardar el cobro de $ 95.000"]);
    await heard();
    expect(told.mock.calls).toEqual([[["No se pudo guardar el cobro de $ 95.000"]]]);
    expect(here).not.toHaveBeenCalled();
  });

  it("S4 UI-17: without the channel in the browser, only this tab leaves, and nothing fails", () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    const tab = signedOutElsewhere("/", { leave: vi.fn(), unsaved: vi.fn() });
    expect(() => {
      tab.tell();
      tab.tellUnsaved(["x"]);
      tab.stop();
    }).not.toThrow();
    vi.unstubAllGlobals();
  });
});
