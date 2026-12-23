// RF-PN-05 («agrandar carriles»): the handle on the chosen lane's bottom edge, at screen size; dragging it makes the
// lane taller or shorter (laneOps.resize, never shorter than what it holds). A finger gets a 44 px tall place to press.
import type { JSX } from "preact";
import type { Bounds } from "../shared/types";

interface LaneHandleProps {
  box: Bounds;
  label: string;
  isTouch: boolean;
  onPress: (event: PointerEvent) => void;
}

export const LaneHandle = ({ box, label, isTouch, onPress }: LaneHandleProps): JSX.Element => (
  <g
    class="bpmnLaneHandle"
    role="button"
    aria-label={label}
    transform={`translate(${box.x + box.width / 2} ${box.y + box.height})`}
    onPointerDown={(event) => {
      event.stopPropagation();
      onPress(event);
    }}
  >
    {isTouch ? (
      <rect class="bpmnLaneHandleHit" x="-44" y="-22" width="88" height="44" />
    ) : (
      <rect class="bpmnLaneHandleHit" x="-30" y="-8" width="60" height="16" />
    )}
    <rect class="bpmnLaneHandleBar" x="-18" y="-3" width="36" height="6" rx="3" />
  </g>
);
