// RF-PN-02, RF-PN-04, RF-PN-17: a sequence flow or an association, drawn by its parts and marked by its look; drawn
// again only when it or its look changes. A line drawn anew without a drag (added, or rerouted by undo or the keys)
// traces itself from its source. For the keys and a screen reader (RF-PN-18) it can take the focus and says its label.
import type { JSX } from "preact";
import { memo } from "preact/compat";
import { useLayoutEffect, useRef } from "preact/hooks";
import type { Association, BpmnFlow, Point } from "../../shared/types";
import { canvasMotion } from "../canvasMotion";
import { useCanvasMotion } from "../MotionContext";
import { SvgParts } from "./SvgParts";
import { shapeClass, type ShapeLook } from "./shapeLook";
import type { SvgPart } from "./svgPart";

interface LineProps<T extends BpmnFlow | Association> {
  element: T;
  draw: (element: T) => SvgPart[];
  look: ShapeLook;
  label: string;
}

const useTrace = (id: string, waypoints: Point[]): { current: SVGGElement | null } => {
  const ref = useRef<SVGGElement>(null);
  const isFirst = useRef(true);
  const motion = useCanvasMotion();
  useLayoutEffect(() => {
    canvasMotion.redrawn(ref.current?.querySelector("path"), { id, isFirst: isFirst.current }, motion);
    isFirst.current = false;
  }, [waypoints]);
  return ref;
};

const LineOf = <T extends BpmnFlow | Association>({
  element,
  draw,
  look,
  label,
}: LineProps<T>): JSX.Element => {
  const ref = useTrace(element.id, element.waypoints);
  return (
    <g
      ref={ref}
      class={shapeClass("bpmnLine", look)}
      data-id={element.id}
      tabindex={-1}
      role="button"
      aria-label={label}
    >
      <SvgParts parts={draw(element)} />
    </g>
  );
};

export const Line = memo(LineOf) as typeof LineOf;
