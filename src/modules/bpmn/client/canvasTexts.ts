// The words the canvas says (RF-PN-20, RF-PN-18): the host gives them in its language. canvas: the drawing's name for
// a screen reader; then each button beside the chosen element, the lane's resize handle and the text box. The rest is
// how each element and each change made with the keys is said (elementLabels, announceChange): kinds names each kind;
// named, inLane and next are templates where {kind}, {name}, {element}, {lane} and {next} are put; changes, the words
// for each change, where {element} is put.
import type { NodeKind } from "../shared/types";

export type ElementKind = NodeKind | "flow" | "association" | "annotation" | "participant" | "lane";

export type KeyChange = "added" | "moved" | "removed" | "undone" | "redone" | "copied" | "pasted";

export interface BpmnCanvasTexts {
  canvas: string;
  appendTask: string;
  appendExclusive: string;
  appendEnd: string;
  connect: string;
  changeKind: string;
  rename: string;
  remove: string;
  resizeLane: string;
  nameBox: string;
  kinds: Record<ElementKind, string>;
  named: string;
  inLane: string;
  next: string;
  changes: Record<KeyChange, string>;
}
