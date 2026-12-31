// RF-GE-18: how big the sheet is seen: as wide as the screen and, pinched, up to four times that, with what is under the fingers staying
// under them.
const most = 4;
// The widest picture an iPhone draws: an A4 of 16 million dots.
const widest = 3400;

export interface Spot {
  x: number;
  y: number;
}
export interface PinchedView {
  // Times the width of the screen.
  zoom: number;
  left: number;
  top: number;
}
export interface Pinch {
  // How much further apart the fingers are.
  times: number;
  // The middle of them, in the box: before and now.
  from: Spot;
  to: Spot;
}

export const pinchZoom = {
  pinched: ({ zoom, left, top }: PinchedView, { times, from, to }: Pinch): PinchedView => {
    const next = Math.min(most, Math.max(1, zoom * times));
    const grown = next / zoom;
    return { zoom: next, left: (left + from.x) * grown - to.x, top: (top + from.y) * grown - to.y };
  },
  // How wide it is drawn, in dots: as it is seen; only a pinched one stops at the widest.
  drawnWidth: ({ box, paper }: { box: number; paper: number }): number =>
    Math.round(Math.max(box, Math.min(paper, widest))),
};
