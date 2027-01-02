// CU-04 RF-LP-02 RF-LP-04: where a list stands, as Planillas says it.
import { countText } from "@modules/es-ar/shared/countText";
import type { SheetControl, SupplierList } from "@shared/lists/types";

// Where a list stands; a file waiting for a parser, by how its request goes (RF-LP-02, RF-LP-04).
export type ListStage = "new" | "current" | "rejected" | "unsure" | "unasked" | "waiting" | "notRecognized";

export const listStageOf = ({ state, parserRequest, wait }: SupplierList): ListStage => {
  if (state !== "pending") return state;
  if (wait) return "unsure";
  return !parserRequest || parserRequest.state === "imported" ? "unasked" : parserRequest.state;
};

const thousands = { hasThousands: true };
// ADR-0067 §6: «2.167 productos, 0 diferencias».
export const controlText = ({ productCount, differenceCount }: SheetControl): string =>
  `${countText(productCount, "producto", thousands)}, ${countText(differenceCount, "diferencia", thousands)}`;

// The line under the state: how it compares with the old reader, the day the parser was asked, why it is still waiting, or that the new
// parser imported it.
export const listStageNote = ({ parserRequest, control }: SupplierList): string | null => {
  if (control) return `Comparado con el lector: ${controlText(control)}`;
  if (!parserRequest) return null;
  const notes = {
    waiting: `el ${parserRequest.on}`,
    notRecognized: "El lector nuevo no la reconoce",
    imported: "Con el lector nuevo",
  };
  return notes[parserRequest.state];
};
