// The product of a line of the delivery note, picked among the ones like what was read (CU-13, RF-CO-10, RF-CO-07, RF-CO-08).
import { describe, expect, it, vi } from "vitest";
import type { LineOption } from "@shared/receive/types";
import { lineNote } from "./lineTexts";
import { receivingOf } from "./receivingOf";
import type { ReceiveStore } from "./ReceiveContext";
import { glue, missing, pliers, reads } from "./receiveTestReading";
import { loaded, resetEachTest } from "./receiveTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const option = (productId: string, change: Partial<LineOption> = {}): LineOption => ({
  ...{ productId, name: productId, brand: "", code: "", isDiscontinued: false },
  ...{ shortName: "pinza", isFeminine: true, unitsPerPack: 1, orderedQuantity: 0, orderPrice: null },
  ...change,
});
const ordered = option("p8", { unitsPerPack: 10, orderedQuantity: 12, orderPrice: 6659.91 });
const unknown = { ...pliers, options: [ordered, option("p7")] };
const notArrived = { ...missing, unitsPerPack: 10, orderedQuantity: 12, orderPrice: 6659.91 };

const withLines = async (...lines: Parameters<ReturnType<typeof reads>["see"]>[0]): Promise<ReceiveStore> => {
  const store = await loaded();
  await reads(store).ends({ lines });
  return store;
};
const at = (store: ReceiveStore, place = 0) => store.lines.value[place] as (typeof store.lines.value)[number];
const shown = (store: ReceiveStore) =>
  store.lines.value.map(({ productId, quantity }) => [productId, quantity]);

describe("the products like what was read", () => {
  it("RF-CO-10 RF-CO-07: one picked brings its pack and its order, which no longer shows as not arrived", async () => {
    const store = await withLines(unknown, notArrived);
    expect(shown(store)).toEqual([
      [null, 2],
      ["p8", 0],
    ]);
    expect(lineNote(at(store), store.order.value)).toBe("Elegí el producto, o se crea provisorio");
    store.pickOption(at(store).id, { ...ordered, orderPriceBefore: 5000 });
    expect(shown(store)).toEqual([["p8", 2]]);
    // RF-CO-09: with its price before the order's discounts, or the note at list price would be another price.
    expect(at(store).orderPriceBefore).toBe(5000);
    expect(at(store)).toMatchObject({ unitsPerPack: 10, orderedQuantity: 12, provisionalName: null });
    expect(receivingOf(store).reading?.isCorrected).toBe(false);
  });

  it("RF-CO-10: «Está bien» leaves the one chosen", async () => {
    const store = await withLines({ ...glue, match: "likely", options: [ordered] });
    store.confirmOption(at(store).id);
    expect(at(store)).toMatchObject({ productId: glue.productId, match: null });
  });

  it("RF-CO-10 RF-CO-08: «No es ese» leaves it to be picked or provisional, and the ordered one not arrived", async () => {
    const store = await withLines({ ...glue, match: "likely", options: [ordered], orderPriceBefore: 5000 });
    store.leaveOption(at(store));
    expect(at(store).orderPriceBefore).toBeUndefined();
    expect(at(store)).toMatchObject({
      ...{ productId: null, provisionalName: "Suprabond transp 100ml est", shortName: "suprabond" },
      ...{ orderedQuantity: 0, match: null, options: [ordered] },
    });
    expect(at(store, 1)).toMatchObject({
      productId: glue.productId,
      readText: "",
      quantity: 0,
      price: 6659.91,
    });
  });

  it("RF-CO-10: without an order, or with another line of it, nothing is added", async () => {
    const store = await withLines({ ...glue, match: "likely" }, glue);
    store.leaveOption(at(store));
    expect(store.lines.value).toHaveLength(2);
    store.supplier.value = "3GE";
    store.leaveOption({ ...at(store, 1), orderedQuantity: null, orderPrice: null });
    expect(at(store, 1)).toMatchObject({ productId: null, orderedQuantity: null });
    expect(store.lines.value).toHaveLength(2);
  });
});
