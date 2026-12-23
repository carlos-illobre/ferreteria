// RF-PN-02, RF-PN-17: a node or an annotation, drawn by its parts and marked by its look. Drawn again only when it
// or its look changes: a change shares what did not change (ADR-0051 §3), so a drag over a thousand elements draws
// only what moves. Added after the diagram opened, it grows in; moved without a drag, it glides (canvasMotion). For the
// keys and a screen reader (RF-PN-18) it can take the focus and says its label (elementLabels).
import type { JSX } from "preact";
import { memo } from "preact/compat";
import { useLayoutEffect, useRef } from "preact/hooks";
import type { Annotation, BpmnNode, Bounds } from "../../shared/types";
import { canvasMotion } from "../canvasMotion";
import { useCanvasMotion } from "../MotionContext";
import { SvgParts } from "./SvgParts";
import { shapeClass, type ShapeLook } from "./shapeLook";
import type { SvgPart } from "./svgPart";

interface ShapeProps<T extends BpmnNode | Annotation> {
  element: T;
  draw: (element: T) => SvgPart[];
  look: ShapeLook;
  label: string;
}

const useShapeMotion = (id: string, bounds: Bounds): { current: SVGGElement | null } => {
  const ref = useRef<SVGGElement>(null);
  const motion = useCanvasMotion();
  const last = useRef<Bounds | null>(null);
  useLayoutEffect(() => {
    const before = last.current;
    last.current = bounds;
    if (ref.current) canvasMotion.placed(ref.current, { id, before, after: bounds }, motion);
  }, [bounds]);
  return ref;
};

const ShapeOf = <T extends BpmnNode | Annotation>({
  element,
  draw,
  look,
  label,
}: ShapeProps<T>): JSX.Element => {
  const ref = useShapeMotion(element.id, element.bounds);
  const kind = "kind" in element ? `bpmnShape bpmnKind-${element.kind}` : "bpmnShape bpmnKind-annotation";
  return (
    <g
      ref={ref}
      class={shapeClass(kind, look)}
      data-id={element.id}
      tabindex={-1}
      role="button"
      aria-label={label}
    >
      <SvgParts parts={draw(element)} />
    </g>
  );
};

export const Shape = memo(ShapeOf) as typeof ShapeOf;
