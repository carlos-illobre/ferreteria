// The message of a refusal of the BPMN module (ADR-0051 §4, RF-PN-11): the module's plain English, except a file
// with elements the editor does not draw, which says them in Spanish words with how many («evento de tiempo (2)»).
import type { UnsupportedElement } from "@modules/bpmn/shared/types";
import { unsupportedElementsText } from "./unsupportedElementsText";

export const refusalMessage = ({
  message,
  elements,
}: {
  message: string;
  elements?: readonly UnsupportedElement[];
}): string =>
  elements
    ? `El archivo tiene elementos que el editor no dibuja: ${unsupportedElementsText(elements)}.`
    : message;
