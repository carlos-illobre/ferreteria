// What a screen may send for a diagram (RF-PN-13, RNF-30): a name up to 80 letters and a description up to 300; a
// change names the diagram and the version it was opened at. The lengths of what is written inside a diagram live
// here too: the name of an element or a lane up to 200 letters, an annotation up to 1000 (checkModel).
import * as v from "valibot";

export const diagramNameMax = 80;
export const diagramDescriptionMax = 300;
export const elementNameMax = 200;
export const annotationTextMax = 1000;

// S6 SRV-8: what a name or a description may not hold, as it is shown in the list, the audit and a downloaded file's
// name: control characters (a description may break lines), the ones that turn the text around and the invisible
// ones, so two names never look the same while being different. A name needs a letter or a number.
// eslint-disable-next-line no-control-regex -- matching the control characters is the point.
const controls = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/u;
const turnsOrHides = /[\u061C\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\u00AD]/u;
const isShown = (text: string): boolean => !controls.test(text) && !turnsOrHides.test(text);
const hidden = new RegExp(`${controls.source}|${turnsOrHides.source}`, "gu");

// What a form keeps of what is typed or pasted: without those characters (they are taken away, not named to the
// person); a name's line break becomes a space.
export const shownText = (text: string, { keepsLines = false } = {}): string => {
  const shown = text.replace(hidden, "");
  return keepsLines ? shown : shown.replace(/\n/g, " ");
};

export const diagramDraftSchema = v.object({
  name: v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(),
    v.maxLength(diagramNameMax),
    v.check((name) => isShown(name) && !name.includes("\n") && /[\p{L}\p{N}]/u.test(name)),
  ),
  description: v.pipe(v.string(), v.trim(), v.maxLength(diagramDescriptionMax), v.check(isShown)),
});

export type DiagramDraft = v.InferOutput<typeof diagramDraftSchema>;

export const diagramRefSchema = v.object({
  id: v.pipe(v.string(), v.nonEmpty(), v.maxLength(100)),
  version: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000_000)),
});

export type DiagramRef = v.InferOutput<typeof diagramRefSchema>;
