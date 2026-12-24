// CU-22 RF-PN-11 RF-PN-13: why a file is not brought in, or a drawing goes no further, as the screen says it: each
// refusal of the BPMN module in Ferrebress's words, with the elements it does not draw and how many of each.
import { laneMax } from "@modules/bpmn/shared/checkModel";
import type { BpmnRefusal, BpmnRefusalCode } from "@modules/bpmn/shared/types";
import { unsupportedElementsText } from "@shared/processes/unsupportedElementsText";
import { canvasLimits } from "./canvasLimits";

const kb = (bytes: number): number => Math.round(bytes / 1024);

const words: Record<BpmnRefusalCode, (refusal: BpmnRefusal) => string> = {
  not_bpmn: () => "Ese archivo no es un diagrama BPMN.",
  doctype_not_allowed: () => "Ese archivo no es un diagrama BPMN.",
  unsupported_elements: ({ elements = [] }) =>
    `El archivo tiene elementos que este editor no dibuja: ${unsupportedElementsText(elements)}. Sacalos en el otro programa y volvé a traerlo.`,
  too_many_participants: () => "El archivo tiene más de un participante.",
  nested_lanes: () => "El archivo tiene carriles dentro de carriles.",
  no_diagram_drawing: () => "El archivo no trae el dibujo del diagrama: exportalo de nuevo con el dibujo.",
  broken_diagram: () => "El archivo tiene errores y no se puede abrir.",
  too_many_elements: ({ limit = 0 }) => `El diagrama es demasiado grande: tiene más de ${limit} elementos.`,
  too_many_lanes: ({ limit = 0 }) =>
    `El diagrama tiene más de ${limit} carriles, el máximo. Sacá algunos para guardarlo.`,
  diagram_too_large: ({ limit = 0 }) => `El diagrama es demasiado grande: pesa más de ${kb(limit)} KB.`,
};

export const fileRefusalText = (refusal: BpmnRefusal): string => words[refusal.code](refusal);

const limitOf: Partial<Record<BpmnRefusalCode, number>> = {
  diagram_too_large: canvasLimits.maxBytes,
  too_many_elements: canvasLimits.maxElements,
  too_many_lanes: laneMax,
};

// RF-PN-11 RF-PN-19: the server read a saved drawing again and refused it ({ code, message }): the same words. Its
// message already names the elements it does not draw in Spanish (refusalMessage); null for any other code.
export const serverRefusalText = (code: string, message: string): string | null => {
  if (code === "unsupported_elements") return message;
  if (!(code in words)) return null;
  const known = code as BpmnRefusalCode;
  return fileRefusalText({
    code: known,
    message,
    ...(limitOf[known] !== undefined && { limit: limitOf[known] }),
  });
};
