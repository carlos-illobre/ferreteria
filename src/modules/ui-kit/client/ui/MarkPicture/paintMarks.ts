// RF-EM-04: the marks over a picture, in its own dots: the same on the screen and in the picture that is sent. Each one with a thin light
// edge, so it is seen on anything.
import type { ArrowMark, LineMark, PictureMark, PictureSpot, TextMark } from "./drawing";
import type { TextBox } from "./textBox";

export type Pen = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface MarkLook {
  color: string;
  edge: string;
  fontOf: (fontSize: number) => string;
  boxOf: (mark: TextMark) => TextBox;
}

const dot = 0.01;
const edgeTimes = 1.7;
const headTimes = 5;

const halfway = (one: PictureSpot, other: PictureSpot): PictureSpot => ({
  x: (one.x + other.x) / 2,
  y: (one.y + other.y) / 2,
});

// Round between one place and the next, as the hand went.
const linePath = ({ spots }: LineMark): Path2D => {
  const path = new Path2D();
  const [first, ...rest] = spots;
  if (!first) return path;
  path.moveTo(first.x, first.y);
  let before = first;
  for (const next of rest) {
    const middle = halfway(before, next);
    path.quadraticCurveTo(before.x, before.y, middle.x, middle.y);
    before = next;
  }
  // A single touch is a dot; a line that goes nowhere at all would not be drawn.
  path.lineTo(before.x + dot, before.y);
  return path;
};

const arrowPaths = ({ tail, tip, size }: ArrowMark): { shaft: Path2D; head: Path2D } => {
  const long = Math.hypot(tip.x - tail.x, tip.y - tail.y) || 1;
  const along = { x: (tip.x - tail.x) / long, y: (tip.y - tail.y) / long };
  const head = Math.min(size * headTimes, long * 0.7);
  const neck = { x: tip.x - along.x * head, y: tip.y - along.y * head };
  const paths = { shaft: new Path2D(), head: new Path2D() };
  paths.shaft.moveTo(tail.x, tail.y);
  paths.shaft.lineTo(neck.x, neck.y);
  const side = head * 0.55;
  paths.head.moveTo(tip.x, tip.y);
  paths.head.lineTo(neck.x - along.y * side, neck.y + along.x * side);
  paths.head.lineTo(neck.x + along.y * side, neck.y - along.x * side);
  paths.head.closePath();
  return paths;
};

// The edge first, all of it, and the color over it.
const inBoth = (pen: Pen, { color, edge }: MarkLook, paint: (isEdge: boolean) => void): void => {
  for (const isEdge of [true, false]) {
    pen.strokeStyle = pen.fillStyle = isEdge ? edge : color;
    paint(isEdge);
  }
};

const paintLine = (pen: Pen, mark: LineMark, look: MarkLook): void => {
  const path = linePath(mark);
  inBoth(pen, look, (isEdge) => {
    pen.lineWidth = mark.size * (isEdge ? edgeTimes : 1);
    pen.stroke(path);
  });
};

const paintArrow = (pen: Pen, mark: ArrowMark, look: MarkLook): void => {
  const { shaft, head } = arrowPaths(mark);
  const edge = mark.size * (edgeTimes - 1);
  inBoth(pen, look, (isEdge) => {
    pen.lineWidth = mark.size + (isEdge ? edge : 0);
    pen.stroke(shaft);
    pen.lineWidth = edge;
    if (isEdge) pen.stroke(head);
    pen.fill(head);
  });
};

const paintText = (pen: Pen, mark: TextMark, look: MarkLook): void => {
  const { x, y, lines, fontSize, lineHeight } = look.boxOf(mark);
  pen.font = look.fontOf(fontSize);
  // In the middle of its line, as the page writes it in its box.
  const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = pen.measureText("");
  const base = y + (lineHeight + up - down) / 2;
  inBoth(pen, look, (isEdge) => {
    pen.lineWidth = mark.size * 1.2;
    lines.forEach((line, at) => {
      if (isEdge) pen.strokeText(line, x, base + at * lineHeight);
      else pen.fillText(line, x, base + at * lineHeight);
    });
  });
};

const paintOne = (pen: Pen, mark: PictureMark, look: MarkLook): void => {
  if (mark.kind === "line") paintLine(pen, mark, look);
  else if (mark.kind === "arrow") paintArrow(pen, mark, look);
  else paintText(pen, mark, look);
};

export const paintMarks = (pen: Pen, marks: readonly PictureMark[], look: MarkLook): void => {
  pen.lineCap = pen.lineJoin = "round";
  for (const mark of marks) paintOne(pen, mark, look);
};
