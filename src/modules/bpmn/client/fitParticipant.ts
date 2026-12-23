// ADR-0051 §3: inside a participant everything stays in a lane. After a change, the participant grows to hold every
// node with a margin, right of its name band: wider to the left or right, its first lane taller upwards and its last
// lane taller downwards (or, without lanes, the participant itself). Nothing else moves.
import { laneBandWidth } from "../shared/laneBounds";
import type { BpmnModel, Bounds, Lane, Participant } from "../shared/types";
import { mapShared } from "./mapShared";

const margin = 20;

interface Edges {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const edgesOf = (boxes: Bounds[]): Edges => ({
  left: Math.min(...boxes.map(({ x }) => x)) - margin,
  top: Math.min(...boxes.map(({ y }) => y)) - margin,
  right: Math.max(...boxes.map(({ x, width }) => x + width)) + margin,
  bottom: Math.max(...boxes.map(({ y, height }) => y + height)) + margin,
});

const grownLanes = (lanes: Lane[], up: number, down: number): Lane[] => {
  const last = lanes.at(-1);
  return mapShared(lanes, (lane) => {
    const height = lane.height + (lane === lanes[0] ? up : 0) + (lane === last ? down : 0);
    return height === lane.height ? lane : { ...lane, height };
  });
};

const fit = (participant: Participant, needed: Edges): Participant => {
  const { bounds, lanes } = participant;
  const lanesBottom =
    bounds.y + (lanes.length ? lanes.reduce((sum, { height }) => sum + height, 0) : bounds.height);
  const left = Math.min(bounds.x, needed.left - laneBandWidth);
  const top = Math.min(bounds.y, needed.top);
  const right = Math.max(bounds.x + bounds.width, needed.right);
  const down = Math.max(0, needed.bottom - lanesBottom);
  const bottom = Math.max(bounds.y + bounds.height, lanesBottom + down);
  const grown = { x: left, y: top, width: right - left, height: bottom - top };
  const taller = grownLanes(lanes, bounds.y - top, down);
  const isSame = (["x", "y", "width", "height"] as const).every((key) => grown[key] === bounds[key]);
  return isSame && taller === lanes ? participant : { ...participant, bounds: grown, lanes: taller };
};

export const fitParticipant = (model: BpmnModel): BpmnModel => {
  const [participant] = model.participants;
  if (!participant || !model.nodes.length) return model;
  const fitted = fit(participant, edgesOf(model.nodes.map(({ bounds }) => bounds)));
  return fitted === participant ? model : { ...model, participants: [fitted] };
};
