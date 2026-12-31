// RF-EM-04: what is drawn over a picture, in the picture's own dots, and the steps it was drawn in. A step never changes: undone, the
// drawing is the very one before, so the same drawing is the same object.
export interface PictureSpot {
  x: number;
  y: number;
}

interface Drawn {
  // How thick its line is; a text goes by it too.
  size: number;
}
export interface LineMark extends Drawn {
  kind: "line";
  spots: readonly PictureSpot[];
}
export interface ArrowMark extends Drawn {
  kind: "arrow";
  tail: PictureSpot;
  tip: PictureSpot;
}
export interface TextMark extends Drawn {
  kind: "text";
  // Its top left corner, if it fits from there (textBox).
  at: PictureSpot;
  text: string;
}
export type PictureMark = LineMark | ArrowMark | TextMark;

export interface Drawing {
  // The last one, on top.
  marks: readonly PictureMark[];
  before: Drawing | null;
}

const step = (before: Drawing, marks: readonly PictureMark[]): Drawing => ({ marks, before });

export const drawings = {
  empty: { marks: [], before: null } as Drawing,
  add: (drawing: Drawing, mark: PictureMark): Drawing => step(drawing, [...drawing.marks, mark]),
  // next: null, it goes away.
  change: (drawing: Drawing, mark: PictureMark, next: PictureMark | null): Drawing =>
    step(
      drawing,
      drawing.marks.flatMap((each) => (each === mark ? (next ?? []) : each)),
    ),
  // One step more: «Deshacer» brings them all back.
  clear: (drawing: Drawing): Drawing => step(drawing, []),
  undo: (drawing: Drawing): Drawing => drawing.before ?? drawing,
};
