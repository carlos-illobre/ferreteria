// What a screen may send for a diagram (RF-PN-13, RNF-30): a name up to 80 letters and a description up to 300; a
// change names the diagram and the version it was opened at. The lengths of what is written inside a diagram live
// here too: the name of an element or a lane up to 200 letters, an annotation up to 1000 (checkModel).
import * as v from "valibot";

export const diagramNameMax = 80;
export const diagramDescriptionMax = 300;
export const elementNameMax = 200;
export const annotationTextMax = 1000;

export const diagramDraftSchema = v.object({
  name: v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(diagramNameMax)),
  description: v.pipe(v.string(), v.trim(), v.maxLength(diagramDescriptionMax)),
});

export type DiagramDraft = v.InferOutput<typeof diagramDraftSchema>;

export const diagramRefSchema = v.object({
  id: v.pipe(v.string(), v.nonEmpty(), v.maxLength(100)),
  version: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000_000)),
});

export type DiagramRef = v.InferOutput<typeof diagramRefSchema>;
