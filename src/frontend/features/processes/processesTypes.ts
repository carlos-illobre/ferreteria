// CU-22 RF-PN-08: what Procesos says between its parts beyond the server's contract (@shared/processes/types).
import type { DiagramData } from "@shared/processes/types";

// Where a save goes: over the diagram at the version it was opened, or into a copy of it («Guardar el mío como copia»).
// S6 SRV-10: a copy also says the name and description on screen, for a diagram deleted meanwhile.
export interface CopyTarget {
  copyOf: string;
  name?: string;
  description?: string;
}

export type SaveTarget = { id: string; version: number } | CopyTarget;

import type { ServerEvents } from "@shared/events/types";

// RF-PN-08: a diagram deleted meanwhile, found on saving it: who did it is not known there.
export const someoneElse = "Otra persona";

// RF-PN-08: what the server tells every open screen of each write (processesChanged): which diagram, and who.
export type HeardChange = ServerEvents["processesChanged"];

// RF-PN-08: someone else saved or deleted a diagram (processesChanged), with who.
export interface DiagramChange {
  id: string;
  kind: "saved" | "deleted";
  by: string;
}

// The diagram open beside the list (computer) or in its page (phone), with its drawing; S6 UI-3: whether the device
// could not read it.
export type OpenDiagram = DiagramData["diagram"] & { isUnreadable?: boolean };
