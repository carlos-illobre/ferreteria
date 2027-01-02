// RF-CO-05: what somebody types as discounts, read whole or refused with why.
import { describe, expect, it } from "vitest";
import { chainProblems, parseChain } from "./parseChain";

describe("parseChain", () => {
  it.each([
    ["10+5+3", [1000, 500, 300]],
    ["10 5 3", [1000, 500, 300]],
    ["10-5-3", [1000, 500, 300]],
    ["−10 −5", [1000, 500]],
    ["10 – 5", [1000, 500]],
    ["10% + 5%", [1000, 500]],
    ["10%5%", [1000, 500]],
    ["10 %", [1000]],
    ["12,5+7.25", [1250, 725]],
    ["10,5", [1050]],
    ["10+5+", [1000, 500]],
    [" 10 + 5 ", [1000, 500]],
    ["10+21", [1000, 2100]],
    ["0", []],
    ["", []],
    ["99,99", [9999]],
  ])("RF-CO-05: «%s»", (typed, chain) => {
    expect(parseChain(typed)).toEqual({ chain });
  });

  it("RF-CO-05: «+5» alone is added to the ones there are", () => {
    expect(parseChain("+5", [1000, 300])).toEqual({ chain: [1000, 300, 500] });
    expect(parseChain("+5+2", [1000])).toEqual({ chain: [1000, 500, 200] });
    expect(parseChain("5", [1000])).toEqual({ chain: [500] });
    expect(parseChain("+", [1000])).toEqual({ chain: [1000] });
  });

  it.each([
    ["−10 −5 +21", chainProblems.vat],
    ["-10 -5 + 10,5", chainProblems.vat],
    ["+21", chainProblems.vat],
    ["10+5 más IVA", chainProblems.vat],
    ["-10+3", chainProblems.surcharge],
    ["10-5+3", chainProblems.surcharge],
    ["$ 500", chainProblems.money],
    ["10,5,3", chainProblems.comma],
    ["10, 5, 3", chainProblems.comma],
    ["10,125", chainProblems.decimals],
    ["10+0", chainProblems.range],
    ["100", chainProblems.range],
    ["10+120", chainProblems.range],
    ["1+1+1+1+1+1+1+1+1+1+1", chainProblems.many],
    ["diez", chainProblems.unread],
    ["10/5", chainProblems.unread],
  ])("RF-CO-05: «%s» is refused: %s", (typed, problem) => {
    expect(parseChain(typed, [1000])).toEqual({ problem });
  });
});
