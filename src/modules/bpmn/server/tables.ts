// The module's tables, as Kysely types (ADR-0051 §5), and the shape of its migrations. updated_by and saved_by are the
// host's user ids, without a foreign key: the users table belongs to each application.
import type { Expression, Kysely } from "kysely";

export interface BpmnTables {
  // id: a UUID made by the host. name_key: the name folded (lowercase, no accents), unique, so a name never repeats
  // whatever its case (RF-PN-13). xml: only what writeBpmn wrote. version: 1 when created, +1 on every save.
  bpmn_diagram: {
    id: string;
    name: string;
    name_key: string;
    description: string;
    xml: string;
    xml_bytes: number;
    xml_sha256: string;
    elements: number;
    version: number;
    created_at: string;
    updated_at: string;
    updated_by: string;
  };
  // The earlier versions only (RF-PN-07): the current one lives in bpmn_diagram.
  bpmn_diagram_version: {
    diagram_id: string;
    version: number;
    xml: string;
    xml_bytes: number;
    saved_at: string;
    saved_by: string;
  };
}

// A migration of the module: the host's migrator passes how its engine ends a CREATE TABLE (SQLite: STRICT;
// PostgreSQL: nothing), so the module writes no engine-specific SQL.
export interface BpmnMigration {
  up: (db: Kysely<unknown>, tableEnd: Expression<unknown>) => Promise<void>;
}
