// RF-LP-09 ADR-0067 §4: the zeros a program lost in front of a code do not make another product.
import { expect, it } from "vitest";
import { sameCodes } from "./sameCodes";

it("RF-LP-09: 101 is «00101» when it can only be that one", () => {
  const same = sameCodes(["101", "A7", "5", "007"], ["00101", "A07", "5", "7", "07"]);
  expect(same("101")).toBe("00101");
  expect(same("5")).toBe("5");
  // Letters are as written; two that may be it are none.
  expect(same("A7")).toBe("A7");
  expect(same("007")).toBe("007");
});

it("RF-LP-09: two of the others that may be the same one stay apart", () => {
  const same = sameCodes(["101", "0101"], ["00101"]);
  expect(same("101")).toBe("101");
  expect(same("0101")).toBe("0101");
});
