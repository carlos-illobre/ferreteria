// RF-GE-17: a question answered in its own row: a yes or no, or one of a few options.
import { expect, it } from "vitest";
import { hasRoomBeside } from "./hasRoomBeside";
import { yesNo } from "./yesNo";

it("RF-GE-17: a yes or no, and what was answered", () => {
  expect(yesNo.options.map(({ label, value }) => [label, yesNo.read(value)])).toEqual([
    ["Sí", true],
    ["No", false],
  ]);
  expect(yesNo.read("thirty")).toBeNull();
});

it("RF-GE-17: short options go beside the question; with a long one, under it", () => {
  expect(hasRoomBeside(yesNo.options)).toBe(true);
  expect(hasRoomBeside([{ label: "Doce letras " }, { label: "Trece letras " }])).toBe(false);
});
