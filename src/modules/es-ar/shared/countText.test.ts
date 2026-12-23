// How many of something a screen says (CU-10: «1 factura», «3 facturas»): zero takes the plural.
import { describe, expect, it } from "vitest";
import { countText } from "./countText";

describe("countText", () => {
  it.each<[number, string]>([
    [1, "1 factura"],
    [3, "3 facturas"],
    [0, "0 facturas"],
  ])("CU-10: %d → %s", (count, text) => {
    expect(countText(count, "factura")).toBe(text);
  });

  it("CU-10: a plural that is not the word plus «s»", () => {
    expect(countText(2, "borrador", { many: "borradores" })).toBe("2 borradores");
    expect(countText(1, "borrador", { many: "borradores" })).toBe("1 borrador");
  });

  it("CU-10: thousands with dots only when asked", () => {
    expect(countText(1234, "producto", { hasThousands: true })).toBe("1.234 productos");
    expect(countText(1234, "producto")).toBe("1234 productos");
  });
});
