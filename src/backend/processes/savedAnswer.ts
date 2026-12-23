// What a save or a «Volver a esta versión» answers (RF-PN-07, RF-PN-11): the version now stored, the diagram's
// name and what the read changed; the versions removed go to the audit (ADR-0051 §8), not to the screen.
import type { BpmnWrite } from "@modules/bpmn/server/bpmnWrite";
import type { SavedDiagram } from "@modules/bpmn/server/saveDiagramXml";
import type { SavedAnswer } from "@shared/processes/types";

export const savedAnswer = async ({ db }: BpmnWrite, saved: SavedDiagram): Promise<SavedAnswer> => {
  const { name } = await db
    .selectFrom("bpmn_diagram")
    .select("name")
    .where("id", "=", saved.id)
    .executeTakeFirstOrThrow();
  return { id: saved.id, version: saved.version, name, notices: saved.notices };
};
