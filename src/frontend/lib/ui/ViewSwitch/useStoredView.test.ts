// «Lista | Tablero» remembered per screen (CU-03 anomalies, CU-17 suggestions): the board by default, the list once
// chosen, and the change animated unless the animations are off (ADR-0014).
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { memoryStorage } from "@modules/ui-kit/client/storage/memoryStorage";
import { useStoredView, type StoredView, type ViewChoice } from "./useStoredView";
import { captureViewItems, playViewSwap } from "./viewSwap";

vi.mock("./viewSwap", () => ({ captureViewItems: vi.fn(), playViewSwap: vi.fn() }));

const spots = new Map([["a", { left: 1 } as DOMRect]]);
const motion = { isOff: false };

const mount = (key: string, initial?: ViewChoice): { now: () => StoredView; leave: () => void } => {
  const parent = {} as Element;
  const seen: StoredView[] = [];
  const Probe = (): null => {
    seen.push(useStoredView(key, initial));
    return null;
  };
  act(() => render(h(Probe, null), parent));
  return { now: () => seen.at(-1) as StoredView, leave: () => act(() => render(null, parent)) };
};

beforeEach(() => {
  motion.isOff = false;
  vi.mocked(captureViewItems).mockReturnValue(spots);
  vi.stubGlobal("localStorage", memoryStorage({ length: 0, key: () => null } as unknown as Storage));
  vi.stubGlobal("document", { documentElement: { dataset: {} } });
  vi.stubGlobal("matchMedia", () => ({ matches: motion.isOff }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("useStoredView", () => {
  it("CU-03: a screen opens on the board until the list is chosen", () => {
    const { now, leave } = mount("anomalies");
    expect(now().view).toBe("board");
    leave();
  });

  it("CU-17: the list, once chosen, is what the screen opens with next time; each screen its own", () => {
    const first = mount("suggestions");
    act(() => first.now().setView("list"));
    expect(first.now().view).toBe("list");
    first.leave();
    expect(localValue.read("ui-view:suggestions")).toBe("list");
    const again = mount("suggestions");
    expect(again.now().view).toBe("list");
    again.leave();
    const other = mount("anomalies");
    expect(other.now().view).toBe("board");
    other.leave();
  });

  it("CU-03: what the screen asks for wins over what was remembered", () => {
    localValue.write("ui-view:anomalies", "list");
    const { now, leave } = mount("anomalies", "board");
    expect(now().view).toBe("board");
    leave();
  });

  it("ADR-0014: changing the view takes where the items were and moves them once drawn", () => {
    const { now, leave } = mount("anomalies");
    act(() => now().setView("list"));
    expect(captureViewItems).toHaveBeenCalledOnce();
    expect(vi.mocked(playViewSwap).mock.calls).toEqual([[spots, false]]);
    act(() => now().setView("board"));
    expect(vi.mocked(playViewSwap).mock.calls.at(-1)).toEqual([spots, true]);
    leave();
  });

  it("ADR-0014: the same view again moves nothing", () => {
    const { now, leave } = mount("anomalies");
    act(() => now().setView("board"));
    expect(captureViewItems).not.toHaveBeenCalled();
    expect(playViewSwap).not.toHaveBeenCalled();
    leave();
  });

  it("ADR-0014: with the animations off, the view changes without moving anything", () => {
    motion.isOff = true;
    const { now, leave } = mount("anomalies");
    act(() => now().setView("list"));
    expect(now().view).toBe("list");
    expect(captureViewItems).not.toHaveBeenCalled();
    expect(playViewSwap).not.toHaveBeenCalled();
    leave();
  });
});
