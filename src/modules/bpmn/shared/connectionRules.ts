// What may connect to what within the basic set (ADR-0051 §3, CU-22): a sequence flow never reaches a start event,
// never leaves an end event and never touches an annotation; an association joins an annotation with a node or a
// sequence flow, either way. That an element never connects to itself is checked by id (checkModel).
import type { NodeKind } from "./types";

export type ConnectionEnd = NodeKind | "annotation" | "flow";
export type Connection = "sequence" | "association";

const drawnItems: ConnectionEnd[] = ["start", "end", "task", "exclusive", "parallel", "flow"];

const allowed: Record<Connection, { from: ConnectionEnd[]; to: ConnectionEnd[] }[]> = {
  sequence: [
    { from: ["start", "task", "exclusive", "parallel"], to: ["end", "task", "exclusive", "parallel"] },
  ],
  association: [
    { from: drawnItems, to: ["annotation"] },
    { from: ["annotation"], to: drawnItems },
  ],
};

export const connectionRules = (connection: Connection, from: ConnectionEnd, to: ConnectionEnd): boolean =>
  allowed[connection].some((rule) => rule.from.includes(from) && rule.to.includes(to));
