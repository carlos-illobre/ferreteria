// RF-EM-04: how the marks are drawn: the theme's pen, which no mode nor palette changes, and the letters of the page.
import type { TextMark } from "./drawing";
import type { MarkLook } from "./paintMarks";
import type { PictureSize } from "./pictureFit";
import { textBox } from "./textBox";

export const markLook = (page: Element, picture: PictureSize): MarkLook => {
  const style = getComputedStyle(page);
  const fontOf = (fontSize: number): string => `700 ${fontSize}px ${style.fontFamily}`;
  const pen = new OffscreenCanvas(1, 1).getContext("2d") as OffscreenCanvasRenderingContext2D;
  const widthOf = (text: string, fontSize: number): number => {
    pen.font = fontOf(fontSize);
    return pen.measureText(text).width;
  };
  return {
    color: style.getPropertyValue("--pen"),
    edge: style.getPropertyValue("--pen-edge"),
    fontOf,
    boxOf: (mark: TextMark) => textBox(mark, picture, widthOf),
  };
};
