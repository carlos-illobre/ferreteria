// Reads a BPMN 2.0 file into the module's model (RF-PN-11, RF-PN-19, ADR-0051 §2 and §6), the same in the browser
// (to warn before sending) and on the server (which decides). In order, it stops at the first problem: the size,
// the text, the XML (no DOCTYPE nor entities, at most 8 deep), a BPMN root, only drawable elements, one participant
// with flat lanes, the drawing of every element and checkModel. Tasks of another type become tasks and data of other
// programs is dropped, each with its notice. Only what writeBpmn writes from the model is ever stored.
import { assembleModel } from "./assembleModel";
import { checkModel } from "./checkModel";
import { type ParsedXml, parseXml } from "./parseXml";
import { readDefinitions } from "./readDefinitions";
import { readDrawing } from "./readDrawing";
import { emptyParts, type ReadParts } from "./readParts";
import { Refused } from "./refused";
import { sourceText } from "./sourceText";
import type { BpmnLimits, BpmnNotice, BpmnRead, BpmnRefusal } from "./types";
import { withValidIds } from "./withValidIds";

const checkStructure = (parts: ReadParts): void => {
  if (parts.unsupported.size) {
    throw new Refused(
      "unsupported_elements",
      [...parts.unsupported].map(([element, count]) => ({ element, count })),
    );
  }
  const [participant] = parts.participants;
  const faults: [boolean, "too_many_participants" | "nested_lanes" | "broken_diagram"][] = [
    [parts.participants.length > 1 || parts.processIds.length > 1, "too_many_participants"],
    [parts.hasNestedLanes, "nested_lanes"],
    [parts.processIds.length === 0, "broken_diagram"],
    [participant ? participant.processRef !== parts.processIds[0] : parts.lanes.length > 0, "broken_diagram"],
  ];
  const fault = faults.find(([isFault]) => isFault);
  if (fault) throw new Refused(fault[1]);
};

const noticesOf = ({ converted, hasForeign }: ReadParts): BpmnNotice[] => [
  ...(converted ? [{ code: "tasks_converted" as const, count: converted }] : []),
  ...(hasForeign ? [{ code: "foreign_data_removed" as const }] : []),
];

const readTree = ({ root, hasForeign }: ParsedXml, limits: BpmnLimits): BpmnRead | BpmnRefusal => {
  if (root.name !== "bpmn:definitions") throw new Refused("not_bpmn");
  const parts = emptyParts(hasForeign);
  readDefinitions(root, parts);
  const [diagram] = parts.diagrams;
  const drawing = diagram ? readDrawing(diagram, parts) : null;
  checkStructure(parts);
  if (!drawing) throw new Refused("no_diagram_drawing");
  const model = withValidIds(assembleModel(parts, drawing));
  return checkModel(model, limits) ?? { model, notices: noticesOf(parts) };
};

export const readBpmn = (source: string | Uint8Array, limits: BpmnLimits): BpmnRead | BpmnRefusal => {
  const text = sourceText(source, limits.maxBytes);
  const parsed = typeof text === "string" ? parseXml(text) : text;
  if ("code" in parsed) return parsed;
  try {
    return readTree(parsed, limits);
  } catch (error) {
    if (error instanceof Refused) return error.refusal;
    throw error;
  }
};
