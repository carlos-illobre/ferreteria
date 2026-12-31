// RNF-30, ADR-0034 §3: the most that is kept of what the AI reads: letters of each text and lines of a page. More than a
// paper has, and no more than its save takes.
import { textLimits } from "../bounds/textLimits";

export const readingLimits = {
  // A name, a number, a line's product.
  name: 200,
  // RF-CO-02: the number of a delivery note.
  deliveryNote: textLimits.deliveryNote,
  // A supplier's code of a product.
  code: 100,
  // A printed line of a delivery note.
  lineText: 300,
  // A whole line of the notebook.
  written: 500,
  lines: 200,
} as const;
