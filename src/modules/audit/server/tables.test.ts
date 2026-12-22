// The module's tables (RF-AU-22, ADR-0050 §4): what its migration leaves matches AuditTables, text and integer columns
// only, and the chain's head starts at seq 0 with a hash of zeros.
import { describe, expect, it } from "vitest";
import { auditTestHost } from "./auditFixtures";
import type { AuditTables } from "./tables";

type Kinds = { [Table in keyof AuditTables]: Record<keyof AuditTables[Table], string> };

const expected: Kinds = {
  audit_entry: {
    id: "text",
    seq: "integer",
    at: "text",
    user_id: "text",
    session_ref: "text null",
    device: "text null",
    ip: "text null",
    route: "text",
    type: "text",
    type_group: "text",
    device_at: "text null",
    reasons: "text",
    outcome: "text",
    outcome_code: "text null",
    summary: "text null",
    prev_hash: "text",
    hash: "text",
  },
  audit_change: {
    entry_id: "text",
    position: "integer",
    table_name: "text",
    record_key: "text",
    kind: "text",
    fields: "text",
  },
  audit_target: { entry_id: "text", kind: "text", target_id: "text", name_then: "text null" },
  audit_head: { seq: "integer", hash: "text", pruned_seq: "integer", pruned_hash: "text" },
};

describe("audit tables", () => {
  it("RF-AU-22: the migration leaves the module's tables, with text and integer columns only", async () => {
    const { db } = await auditTestHost();
    const tables = (await db.introspection.getTables()).filter(({ name }) => name.startsWith("audit_"));
    const kinds = Object.fromEntries(
      tables.map(({ name, columns }) => [
        name,
        Object.fromEntries(
          columns.map((column) => [
            column.name,
            `${column.dataType.toLowerCase()}${column.isNullable ? " null" : ""}`,
          ]),
        ),
      ]),
    );
    expect(kinds).toEqual(expected);
  });

  it("ADR-0050 §6: the chain's head starts at seq 0 with a hash of zeros", async () => {
    const { db } = await auditTestHost();
    const zeros = "0".repeat(64);
    expect(await db.selectFrom("audit_head").selectAll().execute()).toEqual([
      { seq: 0, hash: zeros, pruned_seq: 0, pruned_hash: zeros },
    ]);
  });
});
