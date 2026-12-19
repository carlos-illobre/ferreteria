// What every operation that writes gets (ADR-0047 §2): the host's open transaction, so the module's writes and
// the host's own commit or roll back together; the setup; and who is acting.
import type { Transaction } from "kysely";
import type { AccessSetup, Actor } from "./accessSetup";
import type { AccessTables } from "./tables";

export interface AccessWrite {
  db: Transaction<AccessTables>;
  setup: AccessSetup;
  actor: Actor;
}
