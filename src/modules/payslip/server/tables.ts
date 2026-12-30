// The module's tables, as Kysely types (ADR-0061 §3), and the shape of its migrations. updated_by and saved_by are the host's
// user ids, without a foreign key: the users table belongs to each application.
import type { Expression, Kysely } from "kysely";
import type { ReceiptStatus } from "../shared/receiptSteps";

export interface PayslipTables {
  // version: 1 when created, +1 on every change. logo: a PNG that checkLogo let through, in base64.
  payslip_business: {
    id: string;
    legal_name: string;
    trade_name: string | null;
    tax_id: string;
    address: string;
    logo: string | null;
    // The first one with receipts here (RF-RS-30); null in one loaded before it was asked: it has no receipts until someone says it.
    first_month: string | null;
    // Where the receipt says it was paid; null, at its address (RF-RS-66).
    payment_place: string | null;
    version: number;
    updated_at: string;
    updated_by: string;
  };
  payslip_employee: {
    id: string;
    business_id: string;
    file: string;
    name: string;
    tax_id: string;
    started_on: string;
    left_on: string | null;
    email: string | null;
    version: number;
    updated_at: string;
    updated_by: string;
  };
  // What the accountant confirmed, in rows that are only added. owner_id: an employee, a business or the agreement.
  // content: JSON, as the setting's schema takes it. basis: JSON, what it was confirmed for (settingBasis.ts); null, nothing else. until_month: null while no end is known.
  payslip_setting: {
    owner_id: string;
    setting: string;
    version: number;
    from_month: string;
    until_month: string | null;
    content: string;
    source: string;
    basis: string | null;
    saved_at: string;
    saved_by: string;
  };
  payslip_scale: { version: number; content: string; saved_at: string; saved_by: string };
  // One receipt of a month. Once issued only its signature and its voiding are written. news, amounts, corrections, worked (its
  // lines and heading, as they were seen) and sheet: JSON, the amounts with what they were written for (writtenFor.ts); logo and the PDFs: base64. sheet, logo and pdf are the picture of what was issued: nothing else is read
  // for it again. voided_pdf: the same, with «Anulado» across.
  payslip_receipt: {
    id: string;
    employee_id: string;
    business_id: string;
    month: string;
    kind: "monthly";
    status: ReceiptStatus;
    replaces_id: string | null;
    news: string;
    amounts: string;
    corrections: string;
    worked: string;
    approved_at: string | null;
    approved_by: string | null;
    number: number | null;
    issued_on: string | null;
    issued_at: string | null;
    issued_by: string | null;
    sheet: string | null;
    logo: string | null;
    pdf: string | null;
    signed_on: string | null;
    voided_at: string | null;
    voided_by: string | null;
    void_reason: string | null;
    voided_pdf: string | null;
    version: number;
    updated_at: string;
    updated_by: string;
  };
  // ADR-0063: a phone an employee linked in person: only its public key. id: the credential's; transports: a JSON array. It opens no session of the
  // host's: it is of an employee, never of an account.
  payslip_phone: {
    id: string;
    employee_id: string;
    public_key: string;
    counter: number;
    transports: string;
    linked_at: string;
    linked_by: string;
  };
  // ADR-0063: the links sent to open an issued receipt: the last one made of each is the good one. mail_id: the host's, of how it went out. opened_at: the
  // first time. ended_at: ended before its time, since who gets the mails changed.
  payslip_link: {
    id: string;
    receipt_id: string;
    token_hash: string;
    mail_id: string | null;
    made_at: string;
    expires_at: string;
    opened_at: string | null;
    ended_at: string | null;
  };
}

// A migration of the module: the host's migrator passes how its engine ends a CREATE TABLE (SQLite: STRICT;
// PostgreSQL: nothing), so the module writes no engine-specific SQL.
export interface PayslipMigration {
  up: (db: Kysely<unknown>, tableEnd: Expression<unknown>) => Promise<void>;
}
