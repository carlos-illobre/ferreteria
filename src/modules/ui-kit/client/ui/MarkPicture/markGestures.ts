// RF-EM-04: what a press goes on to do with each tool, until it is released: a line, an arrow, or a text that is put, moved or corrected.
import type { Signal } from "@preact/signals";
import type { ArrowMark, Drawing, LineMark, PictureMark, PictureSpot, TextMark } from "./drawing";
import { type TextBox, textLineHeight } from "./textBox";

export type MarkTool = "line" | "arrow" | "text";

export interface Press {
  spot: PictureSpot;
  // How thick what is drawn is.
  size: number;
  // How much a hand moves without meaning it.
  slack: number;
}

export interface MarkingSetup {
  drawing: Signal<Drawing>;
  boxOf: (mark: TextMark) => TextBox;
}

const apart = (one: PictureSpot, other: PictureSpot): number => Math.hypot(one.x - other.x, one.y - other.y);
const isIn = ({ x, y, width, height }: TextBox, { spot, slack }: Press): boolean =>
  spot.x >= x - slack && spot.x <= x + width + slack && spot.y >= y - slack && spot.y <= y + height + slack;

// What one press goes on to do. start.of: the text of the drawing it is about.
export interface Gesture {
  start: { mark: PictureMark; of: TextMark | null };
  move: (spots: readonly PictureSpot[]) => PictureMark;
  end: () => "keep" | "drop" | "write";
}

const lineGesture = ({ spot, size, slack }: Press): Gesture => {
  let line: LineMark = { kind: "line", size, spots: [spot] };
  let last = spot;
  return {
    start: { mark: line, of: null },
    move: (spots) => {
      const all = [...line.spots];
      for (const next of spots) if (apart(last, next) > slack / 4) all.push((last = next));
      return (line = { ...line, spots: all });
    },
    end: () => "keep",
  };
};

const arrowGesture = ({ spot, size, slack }: Press): Gesture => {
  let arrow: ArrowMark = { kind: "arrow", size, tail: spot, tip: spot };
  return {
    start: { mark: arrow, of: null },
    move: (spots) => (arrow = { ...arrow, tip: spots.at(-1) ?? arrow.tip }),
    // A tap points at nothing.
    end: () => (apart(arrow.tail, arrow.tip) > slack * 2 ? "keep" : "drop"),
  };
};

// On a text: moved, it stays there; only touched, it is corrected. On anything else, a new one.
const textGesture = (press: Press, of: TextMark | null, box: PictureSpot): Gesture => {
  let mark: TextMark = of ?? { kind: "text", size: press.size, at: box, text: "" };
  let isMoved = false;
  return {
    start: { mark, of },
    move: (spots) => {
      const now = spots.at(-1) ?? press.spot;
      isMoved ||= of !== null && apart(now, press.spot) > press.slack;
      const at = { x: box.x + now.x - press.spot.x, y: box.y + now.y - press.spot.y };
      return isMoved ? (mark = { ...mark, at }) : mark;
    },
    end: () => (isMoved ? "keep" : "write"),
  };
};

const textAt =
  ({ drawing, boxOf }: MarkingSetup) =>
  (press: Press): Gesture => {
    const under = drawing
      .peek()
      .marks.filter((mark) => mark.kind === "text")
      .findLast((mark) => isIn(boxOf(mark), press));
    if (under) return textGesture(press, under, boxOf(under));
    const { x, y } = press.spot;
    return textGesture(press, null, { x, y: y - textLineHeight(press.size) / 2 });
  };

export const markGestures = (setup: MarkingSetup): Record<MarkTool, (press: Press) => Gesture> => ({
  line: lineGesture,
  arrow: arrowGesture,
  text: textAt(setup),
});
