// What the server answers in Recibos de sueldo (CU-26, ADR-0028). Amounts in cents; the month, the one it is («2026-12»).
import type { InferOutput } from "valibot";
import type {
  OrdinaryMonth,
  OwnedDatum,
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
  employees: StoredEmployee[];
}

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
