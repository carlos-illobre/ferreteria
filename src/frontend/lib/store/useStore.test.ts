// A screen's store read from its context (ADR-0046): any piece inside the screen reads the same one.
import { createContext, h } from "preact";
import { describe, expect, it } from "vitest";
import { runHook } from "./runHook";
import { useStore } from "./useStore";

const StoreContext = createContext<{ total: number } | null>(null);
const useTotal = (): { total: number } => useStore(StoreContext);

describe("useStore", () => {
  it("ADR-0008: a piece inside the screen's Provider reads its store", () => {
    const store = { total: 1500 };
    expect(runHook(useTotal, (inner) => h(StoreContext.Provider, { value: store }, inner))).toBe(store);
  });

  it("ADR-0008: a piece outside one is a bug, seen at once", () => {
    expect(() => runHook(useTotal)).toThrow("useStore: no Provider above this component");
  });
});
