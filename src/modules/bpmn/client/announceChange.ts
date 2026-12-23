// RF-PN-18 (ADR-0051 §3): what the canvas's live region says after a key changes something, in the host's words: the
// change, with the element it touched said as its label (elementLabels) where the words have an {element}.
import type { BpmnCanvasTexts } from "./canvasTexts";
import { elementLabels } from "./elementLabels";
import { fillText } from "./fillText";
import type { Said } from "./keyDone";

export const announceChange = (texts: BpmnCanvasTexts, { change, model, id }: Said): string => {
  const element = id === null ? "" : elementLabels(model, texts)(id);
  return fillText(texts.changes[change], { element }).trim();
};
