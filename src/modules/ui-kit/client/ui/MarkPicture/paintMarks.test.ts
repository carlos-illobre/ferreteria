// RF-EM-04: what is painted for each mark, with a pen that writes down what it does. The dots themselves: tests/e2e/markPicture.spec.ts.
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import type { PictureMark } from "./drawing";
import { markedPicture } from "./markedPicture";
import { markLook } from "./markLook";
import { type MarkLook, paintMarks, type Pen } from "./paintMarks";

class FakePath {
  steps: string[] = [];
  moveTo = (...to: number[]): unknown => this.steps.push(`move ${to.map(Math.round).join(" ")}`);
  lineTo = (...to: number[]): unknown => this.steps.push(`line ${to.map(Math.round).join(" ")}`);
  quadraticCurveTo = (...to: number[]): unknown => this.steps.push(`curve ${to.map(Math.round).join(" ")}`);
  closePath = (): unknown => this.steps.push("close");
}

let done: string[] = [];
const pen = {
  ...{ strokeStyle: "", fillStyle: "", lineWidth: 0, font: "" },
  clearRect: () => undefined,
  drawImage: () => done.push("picture"),
  measureText: (text: string) => ({
    width: text.length * 10,
    fontBoundingBoxAscent: 20,
    fontBoundingBoxDescent: 6,
  }),
  stroke: ({ steps }: FakePath) =>
    done.push(`${pen.strokeStyle} ${pen.lineWidth.toFixed(1)}: ${steps.join(", ")}`),
  fill: ({ steps }: FakePath) => done.push(`${pen.fillStyle} full: ${steps.join(", ")}`),
  strokeText: (...said: unknown[]) => done.push(`${pen.strokeStyle} edge: ${said.join(" ")}`),
  fillText: (...said: unknown[]) => done.push(`${pen.fillStyle} letters: ${said.join(" ")}`),
};
let sizes: number[][] = [];

beforeAll(() => {
  vi.stubGlobal("Path2D", FakePath);
  vi.stubGlobal("getComputedStyle", () => ({
    fontFamily: "Manrope",
    getPropertyValue: (name: string) => (name === "--pen" ? "red" : "white"),
  }));
  vi.stubGlobal(
    "OffscreenCanvas",
    class {
      constructor(...size: number[]) {
        sizes.push(size);
      }
      getContext = (): unknown => pen;
      convertToBlob = (kind: unknown): Promise<unknown> => Promise.resolve(kind);
    },
  );
});
afterAll(() => vi.unstubAllGlobals());
beforeEach(() => {
  done = [];
  sizes = [];
});

const picture = { width: 200, height: 100 } as ImageBitmap;
const look = (): MarkLook => markLook({} as Element, picture);
const painted = (...marks: PictureMark[]): string[] => {
  paintMarks(pen as unknown as Pen, marks, look());
  return done;
};

it("RF-EM-04: a line, round, over its light edge", () => {
  const spots = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 20, y: 10 },
  ];
  const path = "move 0 0, curve 0 0 5 0, curve 10 0 15 5, line 20 10";
  expect(painted({ kind: "line", size: 10, spots })).toEqual([`white 17.0: ${path}`, `red 10.0: ${path}`]);
});

it("RF-EM-04: a single touch is a dot; a line without places, nothing", () => {
  expect(painted({ kind: "line", size: 10, spots: [{ x: 5, y: 5 }] })[1]).toBe(
    "red 10.0: move 5 5, line 5 5",
  );
  done = [];
  expect(painted({ kind: "line", size: 10, spots: [] })[1]).toBe("red 10.0: ");
});

it("RF-EM-04: an arrow with its head at the tip, shorter in a short one", () => {
  const arrow = { kind: "arrow", size: 4, tail: { x: 0, y: 50 }, tip: { x: 100, y: 50 } } as const;
  const head = "move 100 50, line 80 61, line 80 39, close";
  expect(painted(arrow)).toEqual([
    "white 6.8: move 0 50, line 80 50",
    `white 2.8: ${head}`,
    `white full: ${head}`,
    "red 4.0: move 0 50, line 80 50",
    `red full: ${head}`,
  ]);
  done = [];
  expect(painted({ ...arrow, tip: { x: 10, y: 50 } })[0]).toBe("white 6.8: move 0 50, line 3 50");
  done = [];
  expect(painted({ ...arrow, tip: arrow.tail })[0]).toBe("white 6.8: move 0 50, line 0 50");
});

it("RF-EM-04: a text, line by line, with the page's letters", () => {
  const text = "el total no cambió al cobrar";
  // Lines of 25, the letters in their middle.
  expect(painted({ kind: "text", size: 40 / 9, at: { x: 0, y: 0 }, text })).toEqual([
    "white edge: el total no cambió 0 19.5",
    "white edge: al cobrar 0 44.5",
    "red letters: el total no cambió 0 19.5",
    "red letters: al cobrar 0 44.5",
  ]);
  expect(pen.font).toBe("700 20px Manrope");
});

it("RF-EM-04, ADR-0038 §2: the picture that is given has the marks in it, at its own size, as WebP", async () => {
  const marks: PictureMark[] = [{ kind: "line", size: 2, spots: [{ x: 1, y: 1 }] }];
  const drawn = { marks, look: look() };
  expect(await markedPicture(picture, drawn, 0.7)).toEqual({ type: "image/webp", quality: 0.7 });
  expect(sizes.at(-1)).toEqual([200, 100]);
  expect(done).toEqual(["picture", "white 3.4: move 1 1, line 1 1", "red 2.0: move 1 1, line 1 1"]);
});
