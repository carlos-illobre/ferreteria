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
import type {
  changeEmailSchema,
  saveBusinessSchema,
  saveEmployeeSchema,
  saveLogoSchema,
  saveScaleSchema,
  saveSettingSchema,
} from "./schemas";

export interface PeopleData {
  month: string;
  businesses: StoredBusiness[];
  employees: EmployeeRow[];
}

// With what that month reads of them, confirmed or only proposed.
export interface EmployeeRow extends StoredEmployee {
  category: string;
  hours: number;
  ordinary: OrdinaryMonth | null;
}

// With the agreement's own data.
export type ScaleData = ScaleView & { month: string; settings: SettingView[] };

// ownerName: the employee's or the business's; of the agreement, its name.
export type PendingRow = OwnedDatum & { ownerName: string };
// What is missing for a month's receipts.
export interface PendingData {
  month: string;
  rows: PendingRow[];
}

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
