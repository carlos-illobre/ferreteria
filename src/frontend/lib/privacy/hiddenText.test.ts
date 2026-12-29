// @vitest-environment happy-dom
// RF-PR-12 RF-VP-15: with the eye closed no digit of an amount can be read, however it is written or cut in pieces; the rest of
// the page, as always.
import { describe, expect, it } from "vitest";
import { hiddenText } from "./hiddenText";
import { textNodes } from "./textNodes";

const seen = (html: string): string => {
  document.body.innerHTML = html;
  textNodes(document.body).forEach(hiddenText.mask);
  return document.body.textContent;
};
const amount = (inside: string): string => seen(`<span data-amount>${inside}</span>`);

describe("the eye closed, in a supplier's sheet", () => {
  it("RF-VP-15: an amount says none of its digits, with whatever is around it", () => {
    const written = {
      "1.234,50": "****",
      "$ 4.980,50": "$ ****",
      "21%": "** %",
      "1.234,5%": "** %",
      "U$S 30": "U$S ****",
      "-12": "-****",
      "$ -1.234,50": "$ -****",
      "(1.234,50)": "(****)",
      "€ 45,00": "€ ****",
      "12,5 kg": "**** kg",
      "10 x 6": "**** x ****",
      ",50": "****",
      "30/6": "****/****",
    };
    expect(Object.keys(written).map(amount)).toEqual(Object.values(written));
  });

  it("RF-VP-15: nor cut in pieces", () => {
    for (const pieces of [
      "119<mark>06,44</mark>",
      "11906,<mark>44</mark>",
      "$ 1.<mark>234</mark>,50",
      "1<mark>.2</mark>34",
    ])
      expect(amount(pieces)).not.toMatch(/\d/);
  });

  it("RF-VP-15: opening it, everything is as it was", () => {
    const written = "$ 1.<mark>234</mark>,50 x 12,5 kg";
    amount(written);
    textNodes(document.body).forEach(hiddenText.restore);
    expect(document.body.innerHTML).toBe(`<span data-amount="">${written}</span>`);
  });
});

describe("the eye closed, anywhere else", () => {
  it("RF-PR-12: money and percentages; the other numbers and what the customer pays stay", () => {
    expect(seen("−$ 10.258,40 · 12 un. · 45 % · 7798234")).toBe("−$ **** · 12 un. · ** % · 7798234");
    expect(seen("<b data-keep>$ 100</b>")).toBe("$ 100");
    expect(seen("<b><span data-currency>$</span>1.250</b>")).toBe("$****");
  });

  it("RF-PR-12: what the page writes over a hidden amount is not undone when the eye opens", () => {
    expect(seen("<b>$ 100</b>")).toBe("$ ****");
    const [text] = textNodes(document.body) as [Text];
    text.data = "$ 250";
    hiddenText.forget(text);
    hiddenText.restore(text);
    expect(text.data).toBe("$ 250");
  });

  it("RF-PR-12: a percentage with thousands, or with a point, leaves none of its digits", () => {
    expect(seen("1.250 % y 10.5%")).toBe("** % y ** %");
  });
});
