// ADR-0034 §9: the elements of a list as its JSON is written, whatever the pieces it comes in, and what silences it.
import { describe, expect, it } from "vitest";
import { listReader } from "./listReader";

const seen = (pieces: string[], limits: { mostElements?: number; mostLetters?: number } = {}): unknown[] => {
  const elements: unknown[] = [];
  const onElement = (element: unknown): void => void elements.push(element);
  const read = listReader({ key: "lines", mostElements: 200, mostLetters: 2000, ...limits, onElement });
  pieces.forEach(read);
  return elements;
};

const page = {
  day: 'el "lines": [{"no": 1}] de \\ otro',
  other: [{ lines: [{ no: 2 }] }],
  inner: { lines: [{ no: 3 }] },
  lines: [
    { written: 'Caño 1/2" ] } , \\', price: 1234.5, more: { deep: [1, [2, { a: "}" }]] } },
    { written: "Ñandú 😀 \u0007", price: -1e-7, isPaid: true, customer: null },
    {},
  ],
  after: [{ no: 4 }],
};

describe("whole and in pieces", () => {
  const texts = {
    compact: JSON.stringify(page),
    spaced: JSON.stringify(page, null, 2),
    escaped: JSON.stringify(page).replace(
      /[^ -~]/g,
      (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
    ),
  };

  it.each(Object.entries(texts))(
    "ADR-0034 §9: %s: only the elements of the list, the same as parsed",
    (_, text) => {
      expect(seen([text])).toEqual(page.lines);
      expect(seen(text.split(""))).toEqual(page.lines);
    },
  );

  it.each(Object.entries(texts))("ADR-0034 §9: %s, cut in two at every place", (_, text) => {
    for (let at = 0; at <= text.length; at += 1)
      expect(seen([text.slice(0, at), text.slice(at)])).toEqual(page.lines);
  });

  it("ADR-0034 §9: an element comes with its last brace, never before", () => {
    const text = JSON.stringify(page);
    const ends = page.lines.map((_, at) => {
      const head = JSON.stringify({ ...page, lines: page.lines.slice(0, at + 1), after: undefined });
      return head.length - 2;
    });
    for (let length = 0; length <= text.length; length += 1)
      expect(seen([text.slice(0, length)])).toHaveLength(ends.filter((end) => end <= length).length);
  });
});

describe("what it does not give", () => {
  it.each([
    ["nothing", ""],
    ["no JSON", "No pude leer la foto."],
    ["a list alone", '[{"no":1}]'],
    ["the list as a text", '{"lines":"[{}]"}'],
    ["the list as an object", '{"lines":{"a":{"no":1}}}'],
    ["an empty list", '{"lines":[],"more":[{"no":1}]}'],
    ["loose values", '{"lines":[1,"dos",null]}'],
    ["another name, longer", '{"lines_of_more":[{"no":1}]}'],
    ["a number that may go on", '{"lines":[{"price":15'],
    ["a text after the end", '{"day":null} {"lines":[{"no":1}]}'],
    ["a brace too many", '}}{"lines":[{"no":1}]}'],
  ])("ADR-0034 §9: %s", (_, text) => {
    expect(seen([text])).toEqual([]);
  });

  it("ADR-0034 §9: broken halfway, what came before stays and nothing else comes", () => {
    expect(seen(['{"lines":[{"a":1},{"a":},{"a":3}]}'])).toEqual([{ a: 1 }]);
    expect(seen(['{"lines":[{"a":1},{"a":2],{"a":3}]}'])).toEqual([{ a: 1 }]);
  });

  it("RNF-30: no more elements than asked for, nor one longer than it keeps", () => {
    const text = JSON.stringify({ lines: [{ a: 1 }, { a: 2 }, { a: 3 }] });
    expect(seen([text], { mostElements: 2 })).toEqual([{ a: 1 }, { a: 2 }]);
    const long = JSON.stringify({ lines: [{ a: 1 }, { a: "x".repeat(50) }, { a: 3 }] });
    expect(seen([long], { mostLetters: 40 })).toEqual([{ a: 1 }]);
  });
});
