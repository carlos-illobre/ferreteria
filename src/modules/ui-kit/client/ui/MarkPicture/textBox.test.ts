// RF-EM-04: where a text goes over a picture. Invented letters, all half as wide as they are tall.
import { expect, it } from "vitest";
import { textBox, type TextBox } from "./textBox";

const picture = { width: 200, height: 100 };
// Letters of 18: 9 each, 22 a line.
const boxOf = (text: string, at = { x: 10, y: 10 }): TextBox =>
  textBox({ at, text, size: 4 }, picture, (line, fontSize) => (line.length * fontSize) / 2);

it("RF-EM-04: it starts where it was put, as wide as its letters", () => {
  expect(boxOf("acá no")).toEqual({
    ...{ x: 10, y: 10, width: 54, height: 22.5 },
    ...{ lines: ["acá no"], fontSize: 18, lineHeight: 22.5 },
  });
});

it("RF-EM-04: with nothing written yet there is room for the cursor", () => {
  expect(boxOf("")).toMatchObject({ width: 9, height: 22.5, lines: [""] });
});

it("RF-EM-04: whole inside the picture, though it was put at its edge or out of it", () => {
  expect(boxOf("acá no", { x: 190, y: 95 })).toMatchObject({ x: 146, y: 77.5 });
  expect(boxOf("acá no", { x: -30, y: -30 })).toMatchObject({ x: 0, y: 0 });
});

it("RF-EM-04: in as many lines as it needs, by words; a word wider than the picture is cut", () => {
  expect(boxOf("el total no cambió al cobrar").lines).toEqual(["el total no cambió al", "cobrar"]);
  expect(boxOf(`no ${"x".repeat(25)}`)).toMatchObject({
    lines: ["no", "x".repeat(22), "xxx"],
    x: 2,
    width: 198,
  });
});

it("RF-EM-04: a picture narrower than a letter still gives it its line", () => {
  const box = textBox(
    { at: { x: 0, y: 0 }, text: "ab", size: 4 },
    { width: 5, height: 50 },
    (line) => line.length * 9,
  );
  expect(box).toMatchObject({ lines: ["a", "b"], width: 5 });
});
