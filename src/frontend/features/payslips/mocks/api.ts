// The mock backend of Recibos de sueldo (ADR-0046): what api.ts exports, over mocks/payroll.ts, with the module's own sums.
import { agreementId } from "@modules/payslip/shared/agreementId";
import { calculate } from "@modules/payslip/shared/calculate";
import { lastVersion } from "@modules/payslip/shared/lastVersion";
import type {
  OrdinaryMonth,
  SettingView,
  StoredEmployee,
  WorkedExtra,
} from "@modules/payslip/shared/payrollViews";
import { readerFor } from "@modules/payslip/shared/settingReader";
import { type OwnerKind, settingIds, settings } from "@modules/payslip/shared/settings";
import { scaleIn } from "@modules/payslip/shared/settledValues";
import { settleMonth } from "@modules/payslip/shared/settleMonth";
import { totalsOf } from "@modules/payslip/shared/totalsOf";
import type * as real from "../api";
import logo from "./logo.png";
import { month, payroll, recordOf } from "./payroll";

const news = {
  ...{ absences: 0, extraMinutes50: 0, extraMinutes100: 0, minutesAboveDay: 0, holidays: 0, holidaysOff: 0 },
};

const ordinaryOf = (employee: StoredEmployee): OrdinaryMonth | null => {
  const { facts, agreed } = settleMonth(recordOf(employee), { month, news });
  const none = [{ from: month, until: month, value: 0, source: "" }];
  const { lines } = calculate(facts);
  const { lines: least } = calculate({ ...facts, values: { ...facts.values, agreedExtra: none } });
  if (!lines || !least) return null;
  const { net, gross, cost } = totalsOf(lines);
  const { extra, isBelowScale } = { extra: 0, isBelowScale: false, ...agreed };
  return { net, gross, cost, leastNet: totalsOf(least).net, isBelowScale, extra: Number(extra) };
};

const viewsOf = (ownerId: string, owner: OwnerKind, startedOn = ""): SettingView[] => {
  const rows = payroll.rows.get(ownerId) ?? [];
  const read = readerFor({ employee: { startedOn, leftOn: null }, rows, scales: [] }, month);
  return settingIds
    .filter((setting) => settings[setting].owner === owner)
    .map((setting) => ({
      ...{ setting, ...read(setting) },
      version: lastVersion(rows.filter((row) => row.setting === setting)),
    }));
};

const found = <T extends { id: string }>(rows: readonly T[], id: string): T =>
  rows.find((one) => one.id === id) ?? (rows[0] as T);

export const getPeople: typeof real.getPeople = async () => ({
  ...{ month, businesses: payroll.businesses },
  employees: payroll.employees.map((employee) => {
    const read = readerFor(recordOf(employee), month);
    return {
      ...employee,
      ...{ category: String(read("category").content), hours: Number(read("hours").content?.hours) },
      ordinary: ordinaryOf(employee),
    };
  }),
});

export const getEmployee: typeof real.getEmployee = async (id) => {
  const employee = found(payroll.employees, id);
  return {
    ...{ month, employee, business: found(payroll.businesses, employee.businessId) },
    ...{ settings: viewsOf(id, "employee", employee.startedOn), ordinary: ordinaryOf(employee) },
  };
};

export const getBusiness: typeof real.getBusiness = async (id) => ({
  ...{ month, business: found(payroll.businesses, id), settings: viewsOf(id, "business") },
});

export const getPending: typeof real.getPending = async () => {
  const names = new Map([
    ...payroll.businesses.map(({ id, tradeName, legalName }) => [id, tradeName ?? legalName] as const),
    ...payroll.employees.map(({ id, name }) => [id, name] as const),
  ]);
  const rows = payroll.employees.flatMap((employee) => {
    const owners = { employee: employee.id, business: employee.businessId, agreement: agreementId };
    return settleMonth(recordOf(employee), { month, news }).pending.map((datum) => {
      const ownerId = owners[datum.setting === "scale" ? "agreement" : settings[datum.setting].owner];
      const written = (payroll.rows.get(ownerId) ?? []).filter(({ setting }) => setting === datum.setting);
      const ownerName = names.get(ownerId) ?? "Convenio de Empleados de Comercio";
      return { ...datum, ownerId, ownerName, version: lastVersion(written) };
    });
  });
  return { month, rows: [...new Map(rows.map((row) => [`${row.ownerId} ${row.setting}`, row])).values()] };
};

export const getScale: typeof real.getScale = async () => {
  const { state, scale } = scaleIn(payroll.scales, month);
  const last = payroll.scales.at(-1);
  return {
    ...{ month, state, scale, version: last?.version ?? null, savedAt: last?.savedAt ?? null },
    settings: viewsOf(agreementId, "agreement"),
  };
};

export const getExtra: typeof real.getExtra = async (id, from): Promise<WorkedExtra> => {
  const record = recordOf(found(payroll.employees, id));
  const rows = record.rows.filter(({ setting }) => setting !== "agreedKind");
  const { agreed } = settleMonth({ ...record, rows }, { month: from, news });
  return {
    ...{ lacking: [], extra: agreed?.extra ?? null },
    pay: readerFor({ ...record, rows }, from)("agreedPay").content,
  };
};

export const logoUrlOf: typeof real.logoUrlOf = (id) => payroll.logos.get(id) ?? logo;

const nextId = (): string => crypto.randomUUID();

export const saveBusiness: typeof real.saveBusiness = async ({ id, seen, data }) => {
  const version = (seen ?? 0) + 1;
  if (id === null) {
    const added = { id: nextId(), version, hasLogo: false, ...data };
    payroll.businesses = [...payroll.businesses, added];
    return added;
  }
  payroll.businesses = payroll.businesses.map((one) => (one.id === id ? { ...one, ...data, version } : one));
  return { id, version };
};

export const saveEmployee: typeof real.saveEmployee = async ({ id, seen, data }) => {
  const version = (seen ?? 0) + 1;
  if (id === null) {
    const added = { id: nextId(), version, ...data };
    payroll.employees = [...payroll.employees, added];
    return added;
  }
  payroll.employees = payroll.employees.map((one) => (one.id === id ? { ...one, ...data, version } : one));
  return { id, version };
};

export const changeEmail: typeof real.changeEmail = async ({ id, seen, email }) => {
  const version = seen + 1;
  payroll.employees = payroll.employees.map((one) => (one.id === id ? { ...one, email, version } : one));
  return { id, version };
};

export const saveLogo: typeof real.saveLogo = async ({ id, seen, logo: png }) => {
  const version = seen + 1;
  const hasLogo = png !== null;
  payroll.logos.set(id, `data:image/png;base64,${png ?? ""}`);
  payroll.businesses = payroll.businesses.map((one) => (one.id === id ? { ...one, hasLogo, version } : one));
  return { id, version };
};

export const saveSetting: typeof real.saveSetting = async ({
  ownerId,
  setting,
  from,
  until,
  seen,
  content,
}) => {
  const version = (seen ?? 0) + 1;
  const row = { setting, version, from, until: until ?? null, content, source: "" };
  payroll.rows.set(ownerId, [...(payroll.rows.get(ownerId) ?? []), row]);
  return { version };
};

export const saveScale: typeof real.saveScale = async ({ seen, content }) => {
  const version = (seen ?? 0) + 1;
  payroll.scales = [...payroll.scales, { version, content, savedAt: "2026-12-11T13:00:00.000Z" }];
  return { version };
};
