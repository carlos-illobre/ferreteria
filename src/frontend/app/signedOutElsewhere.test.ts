// RNF-29 CU-01 (S4 UI-17): «Salir» in one tab of the browser closes the session of all of them (the cookie is one):
// the other tabs hear it at once and leave too, so none keeps showing what the person saw (Actividad: names, emails,
// addresses). The tab that left hears nothing of its own; another build on the same site (a branch) neither. S11 NEW-7:
// before, the ones with something not saved are asked to send it.
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Collect, UnsavedItem } from "./leaving";
import type { SignedOutElsewhere } from "./signedOutElsewhere";

const stops: (() => void)[] = [];
afterEach(() => {
  stops.splice(0).forEach((stop) => stop());
  vi.useRealTimers();
});

const heard = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 20));
const sale: UnsavedItem = {
  ...{ id: "1", tab: "a", kind: "sale", state: "failed" },
  text: "No se pudo guardar el cobro de $ 95.000",
};

// A tab: a page of its own, so with its own name.
const openTab = async (
  base: string,
  collect: Collect = async () => [],
): Promise<SignedOutElsewhere & { id: string; leave: ReturnType<typeof vi.fn> }> => {
  vi.resetModules();
  const { signedOutElsewhere } = await import("./signedOutElsewhere");
  const { thisTab } = await import("./turns");
  const leave = vi.fn();
  const tab = signedOutElsewhere(base, { leave, collect });
  stops.push(tab.stop);
  return { ...tab, id: thisTab, leave };
};

describe("signedOutElsewhere", () => {
  it("S4 UI-17: the other tabs of this build leave; the one that left, and another build, do not", async () => {
    const [tab, other, branch] = [await openTab("/"), await openTab("/"), await openTab("/ramas/x/")];
    tab.tell();
    await heard();
    expect([tab, other, branch].map(({ leave }) => leave.mock.calls.length)).toEqual([0, 1, 0]);
  });

  it("S11 NEW-7: hears what each could not save, and leaves none out: one that does not answer in time counts", async () => {
    const tab = await openTab("/");
    const saved = await openTab("/");
    const failed = await openTab("/", async () => [sale]);
    expect(await tab.ask([saved.id, failed.id])).toEqual([sale]);
    expect(await tab.ask([saved.id])).toEqual([]);
    const silent = await openTab("/", () => new Promise(() => undefined));
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    const asked = tab.ask([silent.id]);
    await vi.advanceTimersByTimeAsync(7000);
    expect(await asked).toMatchObject([
      { tab: silent.id, state: "waiting", text: "Guardar lo que quedó en otra pestaña" },
    ]);
  });

  it("S11 NEW-18: tells the tabs what the person said of one of them", async () => {
    const collect = vi.fn<Collect>(async () => []);
    const [tab, other] = [await openTab("/"), await openTab("/", collect)];
    const act = { id: "1", tab: other.id, isRetry: false };
    await tab.ask([other.id], act);
    await tab.ask([other.id]);
    expect(collect.mock.calls).toEqual([[act], [undefined]]);
  });

  it("S11 NEW-7: an answer to a question asked before is not taken for this one's", async () => {
    const answers: ((left: UnsavedItem[]) => void)[] = [];
    const tab = await openTab("/");
    const slow = await openTab("/", () => new Promise((resolve) => void answers.push(resolve)));
    const first = tab.ask([slow.id]);
    await heard();
    const second = tab.ask([slow.id]);
    await heard();
    answers[0]?.([sale]);
    await heard();
    answers[1]?.([]);
    expect(await second).toEqual([]);
    void first;
  });

  it("S4 UI-17: without the channel in the browser, only this tab leaves, and nothing fails", async () => {
    vi.stubGlobal("BroadcastChannel", undefined);
    const tab = await openTab("/");
    tab.tell();
    expect(await tab.ask(["other"])).toEqual([]);
    vi.unstubAllGlobals();
  });
});
