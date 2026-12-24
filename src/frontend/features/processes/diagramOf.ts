// CU-22: the diagram with its drawing, from the server; null once it is gone (deleted by someone else).
import { getDiagram } from "./api";
import type { OpenDiagram } from "./processesTypes";

export const diagramOf = async (id: string): Promise<OpenDiagram | null> =>
  (await getDiagram(id))?.diagram ?? null;
