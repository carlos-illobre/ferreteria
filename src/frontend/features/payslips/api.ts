// CU-26 RF-RS-07 to RF-RS-11 RF-RS-21 RF-RS-57 RF-RS-59 to RF-RS-63: the data of Recibos de sueldo against the backend (ADR-0028);
// mocks/api.ts has the same exports.
import { http } from "@lib/http/http";
import type { WorkedExtra } from "@modules/payslip/shared/payrollViews";
import type {
  BusinessDetail,
  ChangeEmail,
  EmployeeData,
  PendingData,
  PeopleData,
  SaveBusiness,
  SavedRef,
  SaveEmployee,
  SaveLogo,
  SaveScale,
  SaveSetting,
  ScaleData,
} from "@shared/payslips/types";

export const getPeople = (): Promise<PeopleData> => http.get("/api/payslips/people");
export const getEmployee = (id: string): Promise<EmployeeData> =>
  http.get(`/api/payslips/employee/${encodeURIComponent(id)}`);
export const getBusiness = (id: string): Promise<BusinessDetail> =>
  http.get(`/api/payslips/business/${encodeURIComponent(id)}`);
export const getPending = (): Promise<PendingData> => http.get("/api/payslips/pending");
export const getScale = (): Promise<ScaleData> => http.get("/api/payslips/scale");
// RF-RS-57: what a voluntary extra would be from a month on.
export const getExtra = (id: string, month: string): Promise<WorkedExtra> =>
  http.get(`/api/payslips/extra/${encodeURIComponent(id)}/${month}`);
// The version changes with the logo, so the browser never shows an old one.
export const logoUrlOf = (id: string, version: number): string =>
  `/api/payslips/logo/${encodeURIComponent(id)}?v=${version}`;

export const saveBusiness = (saving: SaveBusiness, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/business", saving, key);
export const saveEmployee = (saving: SaveEmployee, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/employee", saving, key);
export const changeEmail = (change: ChangeEmail, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/email", change, key);
export const saveLogo = (saving: SaveLogo, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/logo", saving, key);
export const saveSetting = (change: SaveSetting, key: string): Promise<{ version: number }> =>
  http.post("/api/payslips/setting", change, key);
export const saveScale = (saving: SaveScale, key: string): Promise<{ version: number }> =>
  http.post("/api/payslips/scale", saving, key);
