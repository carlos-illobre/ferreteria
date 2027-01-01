// RF-TE-27: what a person may not do is not among their shortcuts.
import { afterEach, describe, expect, it } from "vitest";
import { myPermissions } from "../Access/myPermissions";
import { keyTable } from "./keyTable";
import { myKeyTable } from "./myKeyTable";

afterEach(() => {
  myPermissions.value = null;
});
const idsOf = (place: string): string[] | undefined =>
  myKeyTable(() => true)
    .find(({ id }) => id === place)
    ?.actions.map(({ id }) => id);

describe("myKeyTable", () => {
  it("RF-TE-27: with everything, the whole table", () => {
    expect(myKeyTable(() => true)).toEqual(keyTable);
  });

  it("RF-TE-27: only the screens they can open, and always the whole app's", () => {
    expect(myKeyTable((id) => id === "sell").map(({ id }) => id)).toEqual(["app", "sell"]);
  });

  it("RF-TE-27: of a screen, only the actions they may do; without any, not the screen", () => {
    myPermissions.value = new Set(["products.view", "orders.manage"]);
    expect(idsOf("catalog")).toEqual(["catalog.find", "catalog.scan", "catalog.order"]);
    expect(idsOf("customer")).toBeUndefined();
    // RF-EM-07: anyone opens Sugerencias; its state is for who reviews them.
    expect(idsOf("feedback")).toBeUndefined();
  });
});
