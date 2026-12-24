// CU-22 RF-PN-08: what Procesos says between its parts beyond the server's contract (@shared/processes/types).
import type { DiagramData } from "@shared/processes/types";

// Where a save goes: over the diagram at the version it was opened, or into a copy of it («Guardar el mío como copia»).
export type SaveTarget = { id: string; version: number } | { copyOf: string };

// RF-PN-08: someone else saved or deleted a diagram (processesChanged), with who.
export interface DiagramChange {
  id: string;
  kind: "saved" | "deleted";
  by: string;
}

// The diagram open beside the list (computer) or in its page (phone), with its drawing.
export type OpenDiagram = DiagramData["diagram"];
