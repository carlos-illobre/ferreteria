// RF-PN-03, RF-PN-05, CU-22 step 4: the lanes of the one participant. The first lane creates the participant around
// the nodes; one more goes at the bottom; taking a lane out gives its place to the lane above it (or below, if it was
// the first), and taking the last one out takes the participant away. Nodes never move but when a lane above them
// grows or shrinks. A node belongs to the lane holding its centre (laneAt).
import { laneBandWidth, laneBounds } from "../shared/laneBounds";
import type { BpmnModel, Lane, Participant, Point } from "../shared/types";
import { boxHolds, centreOf } from "./boxGeometry";
import type { EditorChange } from "./editorChange";
import { fitParticipant } from "./fitParticipant";
import { freshId } from "./freshId";
import { mapShared } from "./mapShared";
import { modelExtent } from "./modelExtent";
import { moveElements } from "./moveElements";

const laneHeight = 150;
const minLaneHeight = 60;
const margin = 30;
const firstPlace = { x: 50, y: 50, width: 600, height: laneHeight };

// Around the nodes, with a margin and the name band; in the first place when there are none.
const poolAround = (model: BpmnModel, id: string): Participant => {
  const extent = modelExtent({ ...model, annotations: [], associations: [] });
  const bounds = extent && {
    x: extent.x - margin - laneBandWidth,
    y: extent.y - margin,
    width: extent.width + 2 * margin + laneBandWidth,
    height: Math.max(laneHeight, extent.height + 2 * margin),
  };
  return { id, name: "", bounds: bounds ?? firstPlace, lanes: [] };
};

const add = (model: BpmnModel): EditorChange => {
  const ids = freshId(model);
  const pool = model.participants[0] ?? poolAround(model, ids("Participant"));
  const height = pool.lanes.length ? laneHeight : pool.bounds.height;
  const lane: Lane = { id: ids("Lane"), name: "", height };
  const bounds = { ...pool.bounds, height: pool.bounds.height + (pool.lanes.length ? height : 0) };
  return {
    model: fitParticipant({ ...model, participants: [{ ...pool, bounds, lanes: [...pool.lanes, lane] }] }),
    id: lane.id,
  };
};

// The lanes without the one at «at», its height given to the one above it (or below, for the first).
const withoutLane = (lanes: Lane[], at: number): Lane[] => {
  const heir = at === 0 ? 1 : at - 1;
  const gone = (lanes[at] as Lane).height;
  return lanes.flatMap((lane, index) => {
    if (index === at) return [];
    return index === heir ? [{ ...lane, height: lane.height + gone }] : [lane];
  });
};

const remove = (model: BpmnModel, laneId: string): BpmnModel => {
  const pool = model.participants.find(({ lanes }) => lanes.some(({ id }) => id === laneId));
  if (!pool) return model;
  if (pool.lanes.length === 1) return { ...model, participants: [] };
  const lanes = withoutLane(
    pool.lanes,
    pool.lanes.findIndex(({ id }) => id === laneId),
  );
  return { ...model, participants: [{ ...pool, lanes }] };
};

// The lane's bottom edge moves; it keeps every node it holds, and what lies below moves with the edge.
const resize = (model: BpmnModel, laneId: string, height: number): BpmnModel => {
  const [pool] = model.participants;
  const placed = pool ? laneBounds(pool).find(({ id }) => id === laneId) : undefined;
  if (!pool || !placed) return model;
  const held = model.nodes.filter(({ bounds }) => boxHolds(placed.bounds, centreOf(bounds)));
  const needed = Math.max(
    minLaneHeight,
    ...held.map(({ bounds }) => bounds.y + bounds.height - placed.bounds.y),
  );
  const by = Math.max(needed, height) - placed.height;
  if (!by) return model;
  const lanes = mapShared(pool.lanes, (lane) =>
    lane.id === laneId ? { ...lane, height: lane.height + by } : lane,
  );
  const resized = {
    ...model,
    participants: [{ ...pool, bounds: { ...pool.bounds, height: pool.bounds.height + by }, lanes }],
  };
  const bottom = placed.bounds.y + placed.height;
  const below = [...model.nodes, ...model.annotations].filter(({ bounds }) => {
    const centre = centreOf(bounds);
    return centre.y > bottom && boxHolds(pool.bounds, centre);
  });
  return moveElements(
    resized,
    below.map(({ id }) => id),
    { x: 0, y: by },
  );
};

const laneAt = (model: BpmnModel, point: Point): string | null =>
  model.participants.flatMap(laneBounds).find(({ bounds }) => boxHolds(bounds, point))?.id ?? null;

export const laneOps = { add, remove, resize, laneAt };
