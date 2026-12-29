// Types of every table, written by hand (ADR-0022 §6): one file per owner in tables/, and each reusable module's
// own (ADR-0047 §7); a test checks they match the database the migrations leave.
import type { AccessTables } from "@modules/access/server/tables";
import type { AnomalyTables } from "@modules/anomalies/server/tables";
import type { AuditTables } from "@modules/audit/server/tables";
import type { BpmnTables } from "@modules/bpmn/server/tables";
import type { MailerTables } from "@modules/mailer/server/tables";
import type { PayslipTables } from "@modules/payslip/server/tables";
import type { NoticesTables } from "@modules/notices/server/tables";
import type { OfflineQueueTables } from "@modules/offline-queue/server/tables";
import type { IdempotencyTables } from "@modules/request-guard/server/tables";
import type { SigninTables } from "@modules/signin/server/tables";
import type { AdminTables } from "./tables/admin";
import type { AnomaliesTables } from "./tables/anomalies";
import type { AppTables } from "./tables/app";
import type { BackupTables } from "./tables/backup";
import type { CommonTables } from "./tables/common";
import type { CustomersTables } from "./tables/customers";
import type { ExpensesTables } from "./tables/expenses";
import type { FeedbackTables } from "./tables/feedback";
import type { InvoicesTables } from "./tables/invoices";
import type { ListsTables } from "./tables/lists";
import type { KpiViews } from "./tables/kpi";
import type { OrdersTables } from "./tables/orders";
import type { ReadingTables } from "./tables/reading";
import type { ReceiveTables } from "./tables/receive";
import type { SalesTables } from "./tables/sales";
import type { SellTables } from "./tables/sell";
import type { SettingsTables } from "./tables/settings";

export type Database = AccessTables &
  AdminTables &
  AnomaliesTables &
  AnomalyTables &
  AuditTables &
  AppTables &
  BackupTables &
  BpmnTables &
  CommonTables &
  CustomersTables &
  ExpensesTables &
  FeedbackTables &
  IdempotencyTables &
  InvoicesTables &
  KpiViews &
  ListsTables &
  MailerTables &
  NoticesTables &
  OfflineQueueTables &
  OrdersTables &
  PayslipTables &
  ReadingTables &
  ReceiveTables &
  SalesTables &
  SellTables &
  SettingsTables &
  SigninTables;
