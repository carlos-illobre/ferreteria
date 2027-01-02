// The list of business and technical tables against the database the migrations leave (RF-CF-06, ADR-0048 §4).
import { describe, expect, it } from "vitest";
import { openDatabase } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import { tableKinds } from "./tableKinds";

// Every table of the migrated schema, Kysely's own included; views hold no rows and are left out.
const migratedTables = async (): Promise<string[]> => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  const tables = await db.introspection.getTables({ withInternalKyselyTables: true });
  return tables.filter(({ isView }) => !isView).map(({ name }) => name);
};

describe("tableKinds", () => {
  it("ADR-0048 §4: every table of the migrated schema is listed, and the list names no other", async () => {
    expect(Object.keys(tableKinds).sort()).toEqual((await migratedTables()).sort());
  });

  it("ADR-0048 §4: the migration tables keep their rows, so the backup says which migrations it has", () => {
    expect(tableKinds.kysely_migration).toBe("business");
    expect(tableKinds.kysely_migration_lock).toBe("business");
  });

  it("ADR-0048 §3.5: the connection with Drive comes back with the copy, so a new machine finds the same folder", () => {
    expect(tableKinds.backup_drive).toBe("business");
  });

  it("ADR-0048 §4: metrics, runs (also the last check of the activity), sessions, passkeys, saved answers, notices and the state of the copies are emptied", () => {
    const technical = Object.entries(tableKinds)
      .filter(([, kind]) => kind === "technical")
      .map(([name]) => name);
    expect(technical.sort()).toEqual(
      [
        "audit_chain_check",
        "backup_drive_copy",
        "backup_drive_file",
        "backup_drive_noted",
        "backup_drive_space",
        "backup_run",
        "backup_turn",
        "daily_run",
        "database_id",
        "idempotency",
        "metric_hour",
        "passkey",
        "payslip_link",
        "payslip_phone",
        "permission_notice",
        "secret_expiry",
        "server_run",
        "session",
        "sure_clock",
      ].sort(),
    );
  });
});
