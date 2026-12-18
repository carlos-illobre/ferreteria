// CU-04 RF-LP-02 RF-LP-04: where a list stands, as Planillas says it.
import type { SupplierList } from "@shared/lists/types";

// Where a list stands; a file waiting for a parser, by how its request goes (RF-LP-02, RF-LP-04).
export type ListStage = "new" | "current" | "rejected" | "unasked" | "waiting" | "notRecognized";

export const listStageOf = ({ state, parserRequest }: SupplierList): ListStage => {
  if (state !== "pending") return state;
  const request = parserRequest?.state;
  return request === "waiting" || request === "notRecognized" ? request : "unasked";
};

// The line under the state: the day the parser was asked, why it is still waiting, or that the new
// parser imported it.
export const listStageNote = ({ parserRequest }: SupplierList): string | null => {
  if (!parserRequest) return null;
  const notes = {
    waiting: `el ${parserRequest.on}`,
    notRecognized: "El lector nuevo no la reconoce",
    imported: "Con el lector nuevo",
  };
  return notes[parserRequest.state];
};
