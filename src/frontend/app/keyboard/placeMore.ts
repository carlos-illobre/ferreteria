// Where «Otras cosas» goes: beside the row, never over it nor over the side menu (at the right if it fits, else at the
// left; a row as wide as the screen has it below, or above, at its end, by its buttons); for the header's actions, below
// the first of them. Always whole on the screen.
export interface Size {
  width: number;
  height: number;
}

export interface Corners {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Place {
  left: number;
  top: number;
}

const GAP = 12;

// The row, and where the screen starts: after the side menu.
export type Near = Corners & { isRow: boolean; start: number };

const underOf = (row: Near, menu: Size, screen: Size): Place => {
  const isBelow = row.bottom + GAP / 2 + menu.height + GAP <= screen.height;
  return {
    left: row.right - menu.width,
    top: isBelow ? row.bottom + GAP / 2 : row.top - menu.height - GAP / 2,
  };
};

const placeOf = (near: Near, menu: Size, screen: Size): Place => {
  if (!near.isRow) return { left: near.left, top: near.bottom + GAP / 2 };
  if (near.right + menu.width + GAP <= screen.width) return { left: near.right + GAP, top: near.top };
  const left = near.left - menu.width - GAP;
  return left >= near.start ? { left, top: near.top } : underOf(near, menu, screen);
};

export const placeMore = (near: Near, menu: Size, screen: Size): Place => {
  const { left, top } = placeOf(near, menu, screen);
  return {
    left: Math.max(GAP, Math.min(left, screen.width - menu.width - GAP)),
    top: Math.max(GAP, Math.min(top, screen.height - menu.height - GAP)),
  };
};
