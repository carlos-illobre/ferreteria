// The refusals the operations on a diagram share (RF-PN-08, RF-PN-09, RF-PN-13, S6 SRV-2). missed: why a write conditioned on
// the version the screen opened touched nothing: the diagram is gone (404) or someone saved it first (409).
import type { Kysely } from "kysely";
import { BpmnError } from "./bpmnError";
import type { BpmnTables } from "./tables";

const notFound = (): BpmnError =>
  new BpmnError(404, { code: "diagram_not_found", message: "The diagram is not there." });

const changed = (): BpmnError =>
  new BpmnError(409, { code: "diagram_changed", message: "Someone saved this diagram since it was opened." });

const nameTaken = (): BpmnError =>
  new BpmnError(409, { code: "diagram_name_taken", message: "Another diagram already has that name." });

const tooMany = (limit: number): BpmnError =>
  new BpmnError(409, { code: "too_many_diagrams", message: "There are as many diagrams as allowed.", limit });

const missed = async (db: Kysely<BpmnTables>, id: string): Promise<BpmnError> => {
  const stored = await db.selectFrom("bpmn_diagram").select("id").where("id", "=", id).executeTakeFirst();
  return stored ? changed() : notFound();
};

export const diagramRefusals = { notFound, changed, nameTaken, tooMany, missed };
