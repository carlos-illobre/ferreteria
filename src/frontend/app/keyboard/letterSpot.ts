// RF-TE-22 (docs/ux/lineamientos.md, «Teclado»): where the letter of a shortcut goes: on the top left corner of its
// button; beside one that is only text, so as not to cover it; «Otras cosas», on the top right of the row.
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type LetterPlace = "corner" | "beside" | "row";

// The letter's side, and how much of it goes out of the button.
const SIDE = 24;
const OUT = 11;

const inside = (box: Box, clip: Box): Box => ({
  left: Math.max(box.left, clip.left),
  top: Math.max(box.top, clip.top),
  right: Math.min(box.right, clip.right),
  bottom: Math.min(box.bottom, clip.bottom),
});

const spots: Record<LetterPlace, (box: Box) => { left: number; top: number }> = {
  corner: ({ left, top }) => ({ left: left - OUT, top: top - OUT }),
  beside: ({ left, top, bottom }) => ({ left: left - SIDE - 6, top: (top + bottom - SIDE) / 2 }),
  row: ({ right, top }) => ({ left: right - SIDE - 9, top: top - 7 }),
};

// clips: what cuts it, the parts of the page that scroll. null: it is scrolled out of sight.
export const letterSpot = (
  box: Box,
  clips: readonly Box[],
  place: LetterPlace,
): { left: number; top: number } | null => {
  const seen = clips.reduce(inside, box);
  if (seen.right - seen.left < OUT || seen.bottom - seen.top < OUT) return null;
  const { left, top } = spots[place](box);
  return { left: Math.max(2, left), top: Math.max(2, top) };
};
