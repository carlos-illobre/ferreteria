// CU-04 RF-LP-21 ADR-0067 §7: a question as the screens show it and, of each of its options, what choosing it says (Choice): the screen
// sends only the option's id.
import type { SheetQuestion } from "@shared/lists/sheetPathTypes";
import type { Choice, Ruling } from "../settle/causeTypes";

// The same question over one product or another («Ver otro producto»).
export interface AskedVariant {
  question: SheetQuestion;
  choices: Record<string, Choice>;
  place: Ruling["place"];
}

export interface AskedCause extends Pick<Ruling, "key" | "kind" | "rowKeys" | "titles"> {
  variants: AskedVariant[];
}
