// What every operation that writes gets (ADR-0051 §5): the host's open transaction, so the module's writes and the
// host's own commit or roll back together (a BpmnError thrown after a write undoes it); the limits of RF-PN-13,
// already cut by clampBpmnLimits; the host's name, as each written file records it; who acts and when.
import type { Transaction } from "kysely";
import type { BpmnLimits } from "../shared/types";
import type { BpmnTables } from "./tables";

export interface BpmnWrite {
  db: Transaction<BpmnTables>;
  limits: BpmnLimits;
  exporter: string;
  userId: string;
  now: string;
}
