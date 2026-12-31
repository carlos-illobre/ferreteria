// RF-EM-04: the picture comes in growing from the small one that was pressed.
type Place = Pick<DOMRect, "left" | "top" | "width">;

// How the big one, held by its top left corner, is over the small one, as wide as it.
export const growFrom = (small: Place, big: Place): string =>
  `translate(${small.left - big.left}px, ${small.top - big.top}px) scale(${small.width / big.width})`;
