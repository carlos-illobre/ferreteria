// The quantity of a line as it is written, and what a barcode reader types over it (RF-VE-07, RF-TE-14).
import { afterEach, describe, expect, it, vi } from "vitest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { lineOf, loadedSell } from "./sellTestStore";

vi.mock("./mocks/api", { spy: true });

afterEach(() => void (toastList.value = []));

describe("a quantity that is written", () => {
  it("RF-VE-07: a quantity can be written; what is not one changes nothing", async () => {
    const store = await loadedSell();
    store.typeQuantity(lineOf(store, "p7"), "2,5");
    store.typeQuantity(lineOf(store, "p3"), "1,5");
    expect([lineOf(store, "p7").quantity, lineOf(store, "p3").quantity]).toEqual([2.5, 1]);
  });

  it("RF-VE-07: «+» goes from the quantity just written, not from the one it was drawn with; of a line that went, nowhere", async () => {
    const store = await loadedSell();
    const drawn = lineOf(store, "p3");
    store.typeQuantity(drawn, "12");
    store.step(drawn, 1);
    expect(lineOf(store, "p3").quantity).toBe(13);
    store.remove(lineOf(store, "p3"));
    store.step(drawn, 1);
    expect(store.lines.value).toHaveLength(3);
  });

  it("RF-TE-14: a code typed by a reader adds its product; of nobody's, nothing", async () => {
    const store = await loadedSell();
    store.addByCode("7791234567890");
    expect(store.lines.value).toHaveLength(4);
    store.addByCode("7798234563857");
    expect(store.lines.value[0]?.productId).toBe("p1");
  });
});
