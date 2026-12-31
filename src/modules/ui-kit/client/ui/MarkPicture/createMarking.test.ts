// RF-EM-04: drawing over a picture: freehand, arrows and texts, and undoing them.
import { signal, type Signal } from "@preact/signals";
import { beforeEach, describe, expect, it } from "vitest";
import { createMarking, type Marking } from "./createMarking";
import { type Drawing, drawings, type PictureSpot, type TextMark } from "./drawing";
import { textBox } from "./textBox";

const at = (x: number, y: number): PictureSpot => ({ x, y });
let drawing: Signal<Drawing>;
let marking: Marking;

beforeEach(() => {
  drawing = signal(drawings.empty);
  marking = createMarking({
    drawing,
    boxOf: (mark) => textBox(mark, { width: 400, height: 300 }, (text) => text.length * 10),
  });
});

const press = (spot: PictureSpot): void => marking.down({ spot, size: 4, slack: 8 });
const drag = (...[first, ...rest]: PictureSpot[]): void => {
  press(first ?? at(0, 0));
  for (const spot of rest) marking.move([spot]);
  marking.up();
};
const write = (spot: PictureSpot, text: string): void => {
  marking.choose("text");
  drag(spot);
  marking.write(text);
  marking.leaveText();
};
const texts = (): string[] =>
  marking.shown.value.filter((mark): mark is TextMark => mark.kind === "text").map(({ text }) => text);

describe("«Marcar» and «Flecha»", () => {
  it("RF-EM-04: «Marcar» comes chosen: the line follows the hand, seen while it is drawn, and is a step once released", () => {
    expect(marking.tool.value).toBe("line");
    press(at(10, 10));
    marking.move([at(20, 10), at(20.5, 10), at(30, 15)]);
    const line = { kind: "line", size: 4, spots: [at(10, 10), at(20, 10), at(30, 15)] };
    expect(marking.shown.value).toEqual([line]);
    expect(drawing.value).toBe(drawings.empty);
    marking.up();
    expect(drawing.value.marks).toEqual([line]);
    expect(marking.shown.value).toEqual([line]);
  });

  it("RF-EM-04: an arrow from its tail to its tip; a tap draws none", () => {
    marking.choose("arrow");
    drag(at(10, 10), at(12, 12));
    expect(drawing.value).toBe(drawings.empty);
    press(at(10, 10));
    marking.move([at(50, 50), at(90, 70)]);
    marking.move([]);
    marking.up();
    expect(drawing.value.marks).toEqual([{ kind: "arrow", size: 4, tail: at(10, 10), tip: at(90, 70) }]);
  });

  it("RF-EM-04: what the browser takes away halfway leaves nothing; without a press, nothing moves", () => {
    press(at(10, 10));
    marking.move([at(40, 40)]);
    marking.cancel();
    marking.move([at(50, 50)]);
    marking.up();
    marking.cancel();
    expect([marking.shown.value, drawing.value]).toEqual([[], drawings.empty]);
  });
});

describe("«Texto»", () => {
  it("RF-EM-04: a tap opens it where it was, and a touch outside only leaves it", () => {
    marking.choose("text");
    drag(at(50, 100), at(60, 100));
    expect(marking.writing.value).toMatchObject({ text: "", at: at(50, 88.75) });
    marking.write("Acá ");
    expect(texts()).toEqual(["Acá "]);
    press(at(300, 200));
    marking.up();
    expect(marking.writing.value).toBeNull();
    expect(drawing.value.marks).toMatchObject([{ text: "Acá" }]);
  });

  it("RF-EM-04: with nothing written there is no mark; writing with none open does nothing", () => {
    write(at(50, 100), "  ");
    marking.write("Nada");
    expect(drawing.value).toBe(drawings.empty);
  });

  it("RF-EM-04: it is moved with a drag, from any of its letters, and undone it goes back", () => {
    write(at(50, 100), "Acá");
    write(at(50, 200), "Allá");
    const before = drawing.value;
    press(at(60, 105));
    marking.move([at(62, 105)]);
    marking.move([]);
    marking.move([at(160, 55)]);
    expect(marking.shown.value).toMatchObject([{ at: at(150, 38.75) }, { text: "Allá" }]);
    marking.up();
    expect(drawing.value.marks).toMatchObject([{ text: "Acá", at: at(150, 38.75) }, { text: "Allá" }]);
    expect(marking.writing.value).toBeNull();
    marking.undo();
    expect(drawing.value).toBe(before);
  });

  it("RF-EM-04: touched, it is corrected in its place; left as it was, it is no step; left empty, it goes", () => {
    write(at(50, 100), "Acá");
    write(at(50, 200), "Allá");
    const before = drawing.value;
    write(at(55, 102), "Acá");
    expect(drawing.value).toBe(before);
    write(at(55, 102), "Acá no");
    expect(texts()).toEqual(["Acá no", "Allá"]);
    write(at(55, 102), "");
    expect(texts()).toEqual(["Allá"]);
  });

  it("RF-EM-04: a line drawn over a text is not the text: what is under the finger is looked for among the texts", () => {
    write(at(50, 100), "Acá");
    marking.choose("line");
    drag(at(50, 100), at(80, 100));
    marking.choose("text");
    drag(at(55, 102));
    expect(marking.writing.value?.text).toBe("Acá");
  });

  it("RF-EM-04: another tool, «Deshacer» or «Borrar todo» leave the text first", () => {
    marking.choose("text");
    drag(at(50, 100));
    marking.write("Acá");
    marking.choose("arrow");
    expect(texts()).toEqual(["Acá"]);
    marking.choose("text");
    drag(at(50, 200));
    marking.write("Allá");
    marking.undo();
    expect(texts()).toEqual(["Acá"]);
    drag(at(50, 200));
    marking.write("Allá");
    marking.clear();
    expect(texts()).toEqual([]);
    marking.undo();
    expect(texts()).toEqual(["Acá", "Allá"]);
  });
});
