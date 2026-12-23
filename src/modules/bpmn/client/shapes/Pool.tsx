// RF-PN-02, RF-PN-03, RF-PN-18: the participant and its lanes, each able to take the focus and saying its label.
// chosen, hovered: the id of the participant or of a lane, or null.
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
  label: (id: string) => string;
}

const lookOf = (id: string, { chosen, hovered }: Omit<PoolProps, "pool" | "label">): ShapeLook =>
  id === chosen ? "chosen" : id === hovered ? "hovered" : null;

const PoolOf = ({ pool, label, ...marks }: PoolProps): JSX.Element => (
  <g class="bpmnParticipant">
    <g
      class={shapeClass("bpmnPoolShape", lookOf(pool.id, marks))}
      data-id={pool.id}
      tabindex={-1}
      role="button"
      aria-label={label(pool.id)}
    >
      <SvgParts parts={poolParts.pool(pool)} />
    </g>
    {poolParts.lanes(pool).map((parts, at) => {
      const id = pool.lanes[at]?.id ?? "";
      return (
        <g
          key={id}
          class={shapeClass("bpmnLaneShape", lookOf(id, marks))}
          data-id={id}
          tabindex={-1}
          role="button"
          aria-label={label(id)}
        >
          <SvgParts parts={parts} />
        </g>
      );
    })}
  </g>
);

export const Pool = memo(PoolOf);
