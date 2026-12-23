// Every piece of Vender reads the same sale in progress (CU-09).
import { h, type ComponentChildren } from "preact";
import { describe, expect, it } from "vitest";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { SellContext } from "./SellContext";
import { loadedSell } from "./sellTestStore";
import { useSell } from "./useSell";

describe("useSell", () => {
  it("CU-09: a piece of the screen gets the store of its Vender", async () => {
    const store = await loadedSell();
    const around = (inner: ComponentChildren) => h(SellContext.Provider, { value: store }, inner);
    expect(runHook(useSell, around)).toBe(store);
  });
});
