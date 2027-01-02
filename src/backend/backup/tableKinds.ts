// Which tables a backup keeps (RF-CF-06, ADR-0048 §4): before checking a snapshot, the technical tables are
// emptied and their sqlite_sequence rows deleted; the business ones keep their rows. Every table of the migrated
// schema is listed here; a new table is classified in the PR of its migration.
import type { Database } from "@backend/db/schema";
import type { KpiViews } from "@backend/db/tables/kpi";

// business: a datum of the store, restored with the backup. technical: state of the server (metrics, runs,
// sessions, passkeys, saved answers, notices), empty after a restore.
export type TableKind = "business" | "technical";

// The kpi_* views hold no rows of their own: they are derived from the business tables.
type TableName = Exclude<keyof Database, keyof KpiViews> | "kysely_migration" | "kysely_migration_lock";

export const tableKinds: Record<TableName, TableKind> = {
  account_imputation: "business",
  account_payment: "business",
  account_refund: "business",
  // RF-CF-29: a restored copy goes on telling how the reading of photos has been going.
  ai_attempt: "business",
  ai_example: "business",
  ai_reading: "business",
  anomaly: "business",
  // The audit log goes in every backup, with its chain head (ADR-0050 §12).
  audit_chain_check: "technical",
  audit_change: "business",
  audit_entry: "business",
  audit_head: "business",
  audit_target: "business",
  authorized_user: "business",
  // The connection with Drive comes back with the copy: a new machine reconnects to the same folder (ADR-0048 §3.5).
  backup_drive: "business",
  backup_drive_copy: "technical",
  backup_drive_file: "technical",
  backup_drive_more: "business",
  backup_drive_noted: "technical",
  backup_drive_space: "technical",
  backup_run: "technical",
  backup_turn: "technical",
  // RF-PN-15: the diagrams and their versions are the store's own data.
  bpmn_diagram: "business",
  bpmn_diagram_version: "business",
  cash_count: "business",
  cash_expected: "business",
  cash_register: "business",
  counter: "business",
  customer: "business",
  daily_run: "technical",
  // Empty after a restore, so the devices download the whole catalog again (ADR-0029 §4).
  database_id: "technical",
  feedback_comment: "business",
  feedback_edit: "business",
  feedback_report: "business",
  // With its comments, or every one of them would be new again.
  feedback_seen: "business",
  feedback_shot: "business",
  fixed_cost: "business",
  fixed_cost_category: "business",
  general_vat_change: "business",
  idempotency: "technical",
  invoice_cost: "business",
  invoice_cost_change: "business",
  // They say which migrations the backup has (ADR-0048 §12).
  kysely_migration: "business",
  kysely_migration_lock: "business",
  list_import: "business",
  list_price_change: "business",
  // ADR-0067 §3: without them no list could be read until someone taught them again.
  list_recipe: "business",
  vat_rate_change: "business",
  // RF-CR-10: which mails were sent, to whom and how each ended.
  mail: "business",
  manual_price: "business",
  metric_hour: "technical",
  // ADR-0060 §3: without them, a database put back could neither open what waits on a device nor tell what it already did.
  offline_entry: "business",
  offline_key: "business",
  offline_review: "business",
  // RF-VE-17: what the shop taught it, slow to teach again.
  paper_text: "business",
  param: "business",
  parser_vat: "business",
  // After a restore everyone enrolls their phone again: a phone revoked after the backup never comes back.
  passkey: "technical",
  // RF-RS-50: who is paid, by whom and with which values: without them no receipt can be made again.
  payslip_business: "business",
  payslip_employee: "business",
  // ADR-0063: in no copy: a phone taken off after it, or a link that ended, never comes back; they are linked and sent again.
  payslip_link: "technical",
  payslip_phone: "technical",
  payslip_receipt: "business",
  payslip_scale: "business",
  payslip_setting: "business",
  permission_notice: "technical",
  price_doubt: "business",
  product: "business",
  product_barcode: "business",
  // ADR-0049 §4: the public settings come back with the database.
  public_setting: "business",
  purchase_order: "business",
  purchase_order_line: "business",
  receiving: "business",
  receiving_line: "business",
  recount: "business",
  role: "business",
  role_permission: "business",
  sale: "business",
  sale_line: "business",
  sale_return: "business",
  sale_return_line: "business",
  // RF-CF-27: the keys never go in a copy, so neither the day they expire; GitHub tells it again at start.
  secret_expiry: "technical",
  server_run: "technical",
  session: "technical",
  stock_movement: "business",
  supplier: "business",
  supplier_invoice: "business",
  // A sheet half done goes on after a restore.
  sheet_path: "business",
  supplier_sheet: "business",
  // Of this machine: a restored copy starts to know its clock again (RNF-33).
  sure_clock: "technical",
  user_charge_ask: "business",
  user_offline: "business",
  user_preference: "business",
  user_role: "business",
  user_shortcut: "business",
};

export const technicalTables: readonly string[] = Object.entries(tableKinds)
  .filter(([, kind]) => kind === "technical")
  .map(([table]) => table);
