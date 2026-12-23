// RF-PN-02, RF-PN-03: the participant and its lanes. chosen, hovered: the id of the participant or of a lane, or null.
import type { JSX } from "preact";
import { memo } from "preact/compat";
import type { Participant } from "../../shared/types";
import { poolParts } from "./poolParts";
import { SvgParts } from "./SvgParts";
import { shapeClass, type ShapeLook } from "./shapeLook";

interface PoolProps {
  pool: Participant;
  chosen: string | null;
  hovered: string | null;
}

const lookOf = (id: string, { chosen, hovered }: Omit<PoolProps, "pool">): ShapeLook =>
  id === chosen ? "chosen" : id === hovered ? "hovered" : null;

const PoolOf = ({ pool, ...marks }: PoolProps): JSX.Element => (
  <g class="bpmnParticipant">
    <g class={shapeClass("bpmnPoolShape", lookOf(pool.id, marks))} data-id={pool.id}>
      <SvgParts parts={poolParts.pool(pool)} />
    </g>
    {poolParts.lanes(pool).map((parts, at) => {
      const id = pool.lanes[at]?.id ?? "";
      return (
        <g key={id} class={shapeClass("bpmnLaneShape", lookOf(id, marks))} data-id={id}>
          <SvgParts parts={parts} />
        </g>
      );
    })}
  </g>
);

export const Pool = memo(PoolOf);
