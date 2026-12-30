// Database tests (ADR-0046): every migration on an empty database, the hand-written types against the schema
// they leave, and a failed start that leaves nothing behind.
import { describe, expect, it } from "vitest";
import type { Kysely } from "kysely";
import { openDatabase } from "./dialect";
import { migrate } from "./migrate";
import { migrationFiles } from "./migrationFiles";
import type { Database } from "./schema";

// Every table and view the types declare, and only those: the columns of each table are checked in
// tables/<owner>.test.ts, the views in tables/kpi.test.ts.
const tables: Record<keyof Database, true> = {
  account_imputation: true,
  account_refund: true,
  account_payment: true,
  ai_example: true,
  ai_reading: true,
  anomaly: true,
  audit_chain_check: true,
  audit_change: true,
  audit_entry: true,
  audit_head: true,
  audit_target: true,
  authorized_user: true,
  backup_drive: true,
  backup_run: true,
  backup_turn: true,
  bpmn_diagram: true,
  bpmn_diagram_version: true,
  cash_count: true,
  cash_register: true,
  counter: true,
  customer: true,
  daily_run: true,
  database_id: true,
  feedback_report: true,
  feedback_shot: true,
  fixed_cost: true,
  fixed_cost_category: true,
  invoice_cost: true,
  idempotency: true,
  kpi_ai_day: true,
  kpi_catalog: true,
  kpi_sales_day: true,
  kpi_sales_hour: true,
  list_import: true,
  list_price_change: true,
  mail: true,
  manual_price: true,
  metric_hour: true,
  offline_entry: true,
  offline_key: true,
  offline_review: true,
  param: true,
  parser_vat: true,
  passkey: true,
  payslip_business: true,
  payslip_employee: true,
  ...{ payslip_link: true, payslip_phone: true },
  payslip_receipt: true,
  ...{ payslip_scale: true, payslip_setting: true },
  permission_notice: true,
  product: true,
  product_barcode: true,
  public_setting: true,
  purchase_order: true,
  purchase_order_line: true,
  receiving: true,
  receiving_line: true,
  recount: true,
  role: true,
  role_permission: true,
  sale: true,
  sale_line: true,
  sale_return: true,
  sale_return_line: true,
  server_run: true,
  session: true,
  stock_movement: true,
  supplier: true,
  sure_clock: true,
  supplier_invoice: true,
  supplier_sheet: true,
  user_offline: true,
  user_preference: true,
  user_role: true,
  user_shortcut: true,
};

const migrated = async (): Promise<Kysely<Database>> => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  return db;
};

const now = "2026-12-16T15:00:00.000Z";
const addUser = async (db: Kysely<Database>): Promise<void> => {
  const user = { id: "u1", email: "user@example.com", created_at: now };
  await db.insertInto("authorized_user").values(user).execute();
};

describe("migrations", () => {
  it("ADR-0022 §6: the migrations leave exactly the tables and views the types declare", async () => {
    const db = await migrated();
    const names = (await db.introspection.getTables()).map(({ name }) => name);
    expect(names.sort()).toEqual(Object.keys(tables).sort());
  });

  it("ADR-0041 §2: running them again on a migrated database changes nothing", async () => {
    const db = await migrated();
    await expect(migrate(db, migrationFiles)).resolves.toBeUndefined();
  });

  it("ADR-0041 §2: a failing migration stops the start and leaves none of the pending ones", async () => {
    const db = openDatabase(":memory:");
    const failing = {
      "202612160000_probe_first": {
        up: async (probe: Kysely<unknown>) => {
          await probe.schema.createTable("probe").addColumn("id", "text").execute();
        },
      },
      "202612160001_probe_broken": {
        up: async () => {
          throw new Error("broken migration");
        },
      },
    };
    await expect(migrate(db, failing)).rejects.toThrow("broken migration");
    expect(await db.introspection.getTables()).toEqual([]);
  });

  it("ADR-0022 §3: tables are STRICT: a value of the wrong type is rejected, as in PostgreSQL", async () => {
    const db = await migrated();
    await addUser(db);
    const wrong = {
      user_id: "u1",
      key: "k1",
      status: "ok" as unknown as number,
      body: null,
      created_at: now,
    };
    await expect(db.insertInto("idempotency").values(wrong).execute()).rejects.toThrow(/cannot store TEXT/);
  });

  it("ADR-0031 §5: removing an authorized email removes its sessions", async () => {
    const db = await migrated();
    await addUser(db);
    const session = {
      user_id: "u1",
      device: "phone" as const,
      expires_at: now,
      unlocked_until: now,
      created_at: now,
    };
    await db
      .insertInto("session")
      .values({ ...session, token_hash: "h1" })
      .execute();
    await db.deleteFrom("authorized_user").where("id", "=", "u1").execute();
    expect(await db.selectFrom("session").selectAll().execute()).toEqual([]);
  });
});
