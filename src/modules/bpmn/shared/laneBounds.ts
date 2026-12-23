// Where each lane of a participant is drawn (ADR-0051 §3): stacked from the participant's top, in order, right of
// its 30-pixel name band.
import type { Bounds, Lane, Participant } from "./types";

export const laneBandWidth = 30;

export const laneBounds = ({ bounds, lanes }: Participant): (Lane & { bounds: Bounds })[] => {
  let y = bounds.y;
  return lanes.map((lane) => {
    const placed = {
      ...lane,
      bounds: { x: bounds.x + laneBandWidth, y, width: bounds.width - laneBandWidth, height: lane.height },
    };
    y += lane.height;
    return placed;
  });
};
