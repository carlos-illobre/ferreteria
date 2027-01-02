// CU-04 RF-LP-02 RF-LP-04: where a list stands, as Planillas says it.
import { countText } from "@modules/es-ar/shared/countText";
import type { SupplierList } from "@shared/lists/types";

// Where a list stands; a file waiting for a parser, by how its request goes (RF-LP-02, RF-LP-04).
export type ListStage =
  | "new"
  | "current"
  | "rejected"
  | "asking"
  | "processing"
  | "importing"
  | "unasked"
  | "waiting"
  | "notRecognized";

// RF-LP-21: while it is on its way, where it is.
const onItsWay: Partial<Record<NonNullable<SupplierList["step"]>, ListStage>> = {
  ...{ question: "asking", older: "asking", queued: "processing", processing: "processing" },
  importing: "importing",
};

const requestStage = (request: SupplierList["parserRequest"]): ListStage =>
  !request || request.state === "imported" ? "unasked" : request.state;

export const listStageOf = ({ state, parserRequest, step }: SupplierList): ListStage => {
  if (state !== "pending") return state;
  const stage = step && onItsWay[step];
  if (stage) return stage;
  return requestStage(parserRequest);
};

// The line under the state: how many of its cells were checked (RF-LP-22), the day the parser was asked, why it is still waiting, or that
// the new parser imported it.
export const listStageNote = ({ parserRequest, checkedCells }: SupplierList): string | null => {
  if (checkedCells !== undefined)
    return `Coinciden ${countText(checkedCells, "celda", { hasThousands: true })} de datos`;
  if (!parserRequest) return null;
  const notes = {
    waiting: `el ${parserRequest.on}`,
    notRecognized: "El lector nuevo no la reconoce",
    imported: "Con el lector nuevo",
  };
  return notes[parserRequest.state];
};
