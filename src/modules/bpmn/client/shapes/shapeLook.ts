// How an element is marked (RF-PN-05, CU-22): chosen, under the mouse, or the element a new line would reach. The
// classes of bpmnEditor.css; a shape that is none of them has only its base class.
export type ShapeLook = "chosen" | "hovered" | "target" | null;

const classes: Record<NonNullable<ShapeLook>, string> = {
  chosen: "bpmnIsChosen",
  hovered: "bpmnIsHovered",
  target: "bpmnIsTarget",
};

export const shapeClass = (base: string, look: ShapeLook): string =>
  look ? `${base} ${classes[look]}` : base;
