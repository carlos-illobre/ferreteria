// Where «Otras cosas» goes: beside the row, never over it (at the right if it fits, else at the left); for the header's
// actions, below the first of them. Always whole on the screen.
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

const GAP = 12;

const besideOf = (row: Corners, menu: Size, screen: Size): number =>
  row.right + menu.width + GAP <= screen.width ? row.right + GAP : row.left - menu.width - GAP;

export const placeMore = (
  near: Corners & { isRow: boolean },
  menu: Size,
  screen: Size,
): { left: number; top: number } => {
  const left = near.isRow ? besideOf(near, menu, screen) : near.left;
  const top = near.isRow ? near.top : near.bottom + GAP / 2;
  return {
    left: Math.max(GAP, Math.min(left, screen.width - menu.width - GAP)),
    top: Math.max(GAP, Math.min(top, screen.height - menu.height - GAP)),
  };
};
