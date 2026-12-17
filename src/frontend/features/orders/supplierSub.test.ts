// The new order's picker under each supplier (CU-12, RF-IN-07): its draft, else how many suggested, in Spanish plural.
import { describe, expect, it } from "vitest";
import { supplierSub } from "./supplierSub";

describe("the supplier picker of a new order (CU-12)", () => {
  it.each([
    ["P-0044", 3, "Seguir el borrador P-0044"],
    [undefined, 1, "1 sugerido por stock mínimo"],
    [undefined, 4, "4 sugeridos por stock mínimo"],
    [undefined, 0, "Sin sugeridos"],
  ])("RF-IN-07: draft %s, %i suggested: «%s»", (draft, suggested, text) => {
    expect(supplierSub(draft, suggested)).toBe(text);
  });
});
