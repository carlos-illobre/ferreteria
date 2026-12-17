// RF-VE-01, ADR-0022 §4: a product is found whatever the case and the accents of what is typed.
import { describe, expect, it } from "vitest";
import { foldSearchText } from "./foldSearchText";

describe("foldSearchText", () => {
  it("RF-VE-01: lower case without accents, the rest as it is", () => {
    expect(foldSearchText('Ácido ACÉTICO Ñandú 6" 1/2')).toBe('acido acetico nandu 6" 1/2');
  });
});
