// RF-PN-10, RF-PN-19: the drawing as an image file, made on the device. The SVG has the shapes the editor draws
// (the same parts), always with the light colours on a white background, whatever the screen's mode and palette;
// it carries no script, no style and no reference to another file, and every name is escaped text. The PNG is this
// SVG drawn at pngScale (the page does it, BpmnCanvas.exportPng). width, height: the drawing's, with a margin.
import { xmlElement } from "../shared/xmlElement";
import type { BpmnModel } from "../shared/types";
import { modelExtent } from "./modelExtent";
import { annotationParts } from "./shapes/annotationParts";
import { lineParts } from "./shapes/lineParts";
import { nodeParts } from "./shapes/nodeParts";
import { poolParts } from "./shapes/poolParts";
import type { PartName, SvgPart } from "./shapes/svgPart";
import { textMetrics } from "./textMetrics";

export interface DiagramImage {
  svg: string;
  width: number;
  height: number;
}

export const pngScale = 2;

// S6 UI-6: a PNG never bigger than a phone can draw: at most pngSideMax pixels a side and pngPixelsMax in all; a
// larger drawing is drawn smaller (its SVG keeps every detail).
const pngSideMax = 4096;
const pngPixelsMax = 16_000_000;

export const pngScaleFor = (width: number, height: number): number =>
  Math.min(pngScale, pngSideMax / width, pngSideMax / height, Math.sqrt(pngPixelsMax / (width * height)));

const margin = 20;
const ink = "#1f2328";
const paper = "#ffffff";
const band = "#f3f4f6";
const font = "Arial, Helvetica, sans-serif";
const line = (width: number) => ({ fill: "none", stroke: ink, "stroke-width": width });
const shape = (width: number) => ({ fill: paper, stroke: ink, "stroke-width": width });

// The light look of each part; bpmnEditor.css gives the same values when the host fills no --bpmn-* variable.
const lightLook: Record<PartName, Record<string, string | number>> = {
  bpmnStartEvent: shape(2),
  bpmnEndEvent: shape(4),
  bpmnTask: shape(2),
  bpmnGateway: shape(2),
  bpmnMarker: { ...line(3.5), "stroke-linecap": "round" },
  bpmnName: { fill: ink, "font-family": font, "font-size": textMetrics.fontSize },
  bpmnPool: shape(1.5),
  bpmnPoolBand: { ...shape(1.5), fill: band },
  bpmnLane: line(1),
  bpmnFlowLine: { ...line(2), "stroke-linejoin": "round" },
  bpmnArrow: { fill: ink, stroke: ink, "stroke-width": 1, "stroke-linejoin": "round" },
  bpmnAssociation: { ...line(1.5), "stroke-dasharray": "2 4", "stroke-linecap": "round" },
  bpmnNote: line(2),
};

const partsOf = (model: BpmnModel): SvgPart[] => [
  ...model.participants.flatMap((pool) => [...poolParts.pool(pool), ...poolParts.lanes(pool).flat()]),
  ...model.flows.flatMap(lineParts.flow),
  ...model.associations.flatMap(lineParts.association),
  ...model.nodes.flatMap(nodeParts),
  ...model.annotations.flatMap(annotationParts),
];

const written = ({ tag, part, attrs, text }: SvgPart): string[] =>
  xmlElement(tag, { ...attrs, ...lightLook[part] }, text ?? []);

export const diagramImage = (model: BpmnModel): DiagramImage => {
  const extent = modelExtent(model) ?? { x: 0, y: 0, width: 0, height: 0 };
  const width = Math.ceil(extent.width + 2 * margin);
  const height = Math.ceil(extent.height + 2 * margin);
  const left = extent.x - margin;
  const top = extent.y - margin;
  const svg = xmlElement(
    "svg",
    { xmlns: "http://www.w3.org/2000/svg", width, height, viewBox: `${left} ${top} ${width} ${height}` },
    [
      ...xmlElement("rect", { x: left, y: top, width, height, fill: paper }),
      ...partsOf(model).flatMap(written),
    ],
  );
  return { svg: `${svg.join("\n")}\n`, width, height };
};
