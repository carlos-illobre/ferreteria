// The board makes its way in once, its columns and cards in cascade (CU-03, CU-17, ADR-0014); a later render does
// not replay it. Vitest runs in Node: the hook is mounted as a screen would (boardPageFixtures).
import { act } from "preact/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mountHook } from "./boardPageFixtures";
import { useEntering } from "./useEntering";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useEntering", () => {
  it("CU-03: the board is entering for its first 1.4 s, then no more", () => {
    const hook = mountHook(() => useEntering(), {});
    expect(hook.value()).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1399);
    });
    expect(hook.value()).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(hook.value()).toBe(false);
  });

  it("CU-17: a board that leaves before then forgets its timer", () => {
    const hook = mountHook(() => useEntering(), {});
    hook.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
