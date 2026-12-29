// What the server answers in Recibos de sueldo (CU-26, ADR-0028). Amounts in cents; the month, the first one without a
// receipt («2026-12»): what is filled in counts from it (RF-RS-63).
import type { InferOutput } from "valibot";
import type {
  OrdinaryMonth,
  OwnedDatum,
  ScaleView,
  SettingView,
  StoredBusiness,
  StoredEmployee,
} from "@modules/payslip/shared/payrollViews";
import type { ShownMail } from "@modules/mailer/shared/types";
import type { MonthToMake, ReceiptDetail, ReceiptRow } from "@modules/payslip/shared/receiptViews";
import type {
  changeEmailSchema,
  correctLineSchema,
  issueReceiptSchema,
  mailReceiptSchema,
  makeReceiptsSchema,
  markSignedSchema,
  refSchema,
  saveAmountsSchema,
  saveBusinessSchema,
  saveEmployeeSchema,
  saveLogoSchema,
  saveNewsSchema,
  saveScaleSchema,
  saveSettingSchema,
  voidReceiptSchema,
} from "./schemas";

export interface PeopleData {
  businesses: StoredBusiness[];
  employees: EmployeeRow[];
}

// With what their first month without a receipt reads of them, confirmed or only proposed.
export interface EmployeeRow extends StoredEmployee {
  category: string;
  hours: number;
  ordinary: OrdinaryMonth | null;
}

// With the agreement's own data.
export type ScaleData = ScaleView & { month: string; settings: SettingView[] };

// ownerName: the employee's or the business's; of the agreement, its name.
export type PendingRow = OwnedDatum & { ownerName: string };

export interface EmployeeData {
  month: string;
  employee: StoredEmployee;
  business: StoredBusiness;
  settings: SettingView[];
  // Null while something is missing to know it (RF-RS-04).
  ordinary: OrdinaryMonth | null;
}

export interface BusinessDetail {
  month: string;
  business: StoredBusiness;
  settings: SettingView[];
}

// RF-RS-36 to RF-RS-40: an issued receipt and the mail. sent: every time, the last one first.
export interface ReceiptMail {
  // The employee's address as it is now; null: none.
  to: string | null;
  // Whether there is a mailbox to send from (RF-CR-13).
  isReady: boolean;
  subject: string;
  text: string;
  attachmentName: string;
  sent: ShownMail[];
}

// today: the server's, for the dates that are written when issuing and signing (RF-RS-29, RF-RS-44).
// mail: null until it is issued.
export type ReceiptData = ReceiptDetail & { today: string; mail: ReceiptMail | null };

// RF-RS-43: every receipt, last month first.
export interface ReceiptsData {
  // «Hacer los de diciembre»: the months that lack some.
  toMake: MonthToMake[];
  // mail: the last one that went out or, with none, how the last one ended (RF-RS-43).
  receipts: (ReceiptRow & { businessName: string; mail: Pick<ShownMail, "state" | "askedAt"> | null })[];
}

export interface SavedRef {
  id: string;
  version: number;
}

export type SaveBusiness = InferOutput<typeof saveBusinessSchema>;
export type SaveEmployee = InferOutput<typeof saveEmployeeSchema>;
export type ChangeEmail = InferOutput<typeof changeEmailSchema>;
export type SaveLogo = InferOutput<typeof saveLogoSchema>;
export type SaveSetting = InferOutput<typeof saveSettingSchema>;
export type SaveScale = InferOutput<typeof saveScaleSchema>;
export type ReceiptRef = InferOutput<typeof refSchema>;
export type MakeReceipts = InferOutput<typeof makeReceiptsSchema>;
export type SaveNews = InferOutput<typeof saveNewsSchema>;
export type SaveAmounts = InferOutput<typeof saveAmountsSchema>;
export type CorrectLine = InferOutput<typeof correctLineSchema>;
export type IssueReceipt = InferOutput<typeof issueReceiptSchema>;
export type MarkSigned = InferOutput<typeof markSignedSchema>;
export type MailReceipt = InferOutput<typeof mailReceiptSchema>;
export type VoidReceipt = InferOutput<typeof voidReceiptSchema>;
