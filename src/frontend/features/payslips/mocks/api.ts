// The mock backend of Recibos de sueldo (ADR-0046): what api.ts exports, over mocks/payroll.ts, with the module's own sums.
import { HttpError } from "@lib/http/HttpError";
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
import type { SavedRef } from "@shared/payslips/types";
import type * as real from "../api";
import { qrPath } from "@domain/QrCode/qrPath";
import { phoneLink } from "@shared/payslips/phoneLink";
import logo from "./logo.png";
import { linkPhoneOf, phonesOf, unlinkPhoneOf } from "./phones";
import { month, payroll, recordOf } from "./payroll";
import receiptPdf from "@domain/mocks/receipt.pdf?url";
import { detailOf, isMade, type MockReceipt, newReceipt, nextNumber, receipts, today } from "./receipts";

const news = {
  ...{
    absences: 0,
    extraMinutes50: 0,
    extraMinutes100: 0,
    minutesAboveDay: 0,
    holidays: 0,
    holidaysOff: 0,
    vacationDays: 0,
  },
};

const ordinaryOf = (employee: StoredEmployee): OrdinaryMonth | null => {
  const { facts, agreed } = settleMonth(recordOf(employee), { month, news, isUsual: true });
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
  const read = readerFor(
    { employee: { startedOn, leftOn: null }, staff: { people: [], openFrom: null }, rows, scales: [] },
    month,
  );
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
  businesses: payroll.businesses,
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
    phones: phonesOf(id),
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
      return { ...datum, month, ownerId, ownerName, version: lastVersion(written) };
    });
  });
  return [...new Map(rows.map((row) => [`${row.ownerId} ${row.setting}`, row])).values()];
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
  const { agreed } = settleMonth({ ...record, rows }, { month: from, news, isUsual: true });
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

const receiptAt = (id: string): MockReceipt => found(receipts.all, id);
const businessNameOf = (id: string): string => String(found(payroll.businesses, id).tradeName);
const january = "2027-01";

export const getReceipts: typeof real.getReceipts = async () => {
  const { length: count } = payroll.employees.filter(({ id }) => !isMade(id, january));
  return {
    toMake: count > 0 ? [{ month: january, count }] : [],
    receipts: receipts.all.map(detailOf).map((row) => ({
      ...{ ...row, businessName: businessNameOf(row.businessId) },
      mail: row.mail?.sent[0] ?? null,
    })),
  };
};
export const getReceipt: typeof real.getReceipt = async (id) => detailOf(receiptAt(id));

export const getReceiptPdf: typeof real.getReceiptPdf = async () => (await fetch(receiptPdf)).blob();

// After voiding one, the next starts with its news.
const startOf = (employeeId: string, asked: string): Partial<MockReceipt> => {
  const voided = receipts.all.find((one) => one.employeeId === employeeId && one.month === asked);
  return { month: asked, ...(voided && { replaces: String(voided.number), news: voided.news }) };
};
export const makeReceipts: typeof real.makeReceipts = async ({ month: asked, employeeId }) => {
  const waiting = payroll.employees.filter(({ id }) => id === (employeeId ?? id) && !isMade(id, asked));
  const made = waiting.map(({ id }) => newReceipt(nextId(), id, startOf(id, asked)));
  receipts.all = [...made, ...receipts.all];
  return { ids: made.map(({ id }) => id) };
};

const change = ({ id, seen }: { id: string; seen: number }, changes: Partial<MockReceipt>): SavedRef => {
  const version = seen + 1;
  // As the server does with what somebody else changed in between.
  const code = "payslip_changed";
  if (receiptAt(id).version !== seen)
    throw new HttpError({ kind: "saveFailed", status: 409, code, message: code });
  receipts.all = receipts.all.map((one) => (one.id === id ? { ...one, ...changes, version } : one));
  return { id, version };
};
// What is changed after it was sent has to be looked at again.
const written = (ref: { id: string; seen: number }, changes: Partial<MockReceipt>): SavedRef =>
  change(ref, { ...changes, status: receiptAt(ref.id).status === "draft" ? "draft" : "review" });

export const saveNews: typeof real.saveNews = async ({ news: asked, ...ref }) =>
  written(ref, { news: asked });
export const saveAmounts: typeof real.saveAmounts = async ({ amounts, ...ref }) =>
  written(ref, { amounts: amounts as MockReceipt["amounts"] });
export const correctLine: typeof real.correctLine = async ({
  correction: { line, written: fix },
  ...ref
}) => {
  const others = Object.entries(receiptAt(ref.id).corrections).filter(([id]) => id !== line);
  const by = { by: "user", at: "2026-12-11T13:00:00.000Z" };
  const corrections = Object.fromEntries([...others, ...(fix ? [[line, { ...fix, ...by }] as const] : [])]);
  return written(ref, { corrections });
};
export const recalculate: typeof real.recalculate = async (ref) => written(ref, {});
export const sendToReview: typeof real.sendToReview = async (ref) => change(ref, { status: "review" });
export const backToDraft: typeof real.backToDraft = async (ref) => change(ref, { status: "draft" });
export const approveReceipt: typeof real.approveReceipt = async (ref) => change(ref, { status: "approved" });
export const issueReceipt: typeof real.issueReceipt = async ({ id, seen }) =>
  change({ id, seen }, { status: "issued", number: nextNumber(), issuedOn: today });
export const markSigned: typeof real.markSigned = async ({ signedOn, ...ref }) => change(ref, { signedOn });
// The first minutes of the shop's day in the mocks.
export const mailReceipt: typeof real.mailReceipt = async ({ id, seen }) => {
  if (receiptAt(id).version !== seen) change({ id, seen }, {});
  const mailedAt = [`${today}T13:32:00.000Z`, ...(receiptAt(id).mailedAt ?? [])];
  receipts.all = receipts.all.map((one) => (one.id === id ? { ...one, mailedAt } : one));
  return { id, state: "sent" };
};
export const voidReceipt: typeof real.voidReceipt = async ({ reason, ...ref }) =>
  change(ref, { status: "voided", voidReason: reason });
export const deleteDraft: typeof real.deleteDraft = async ({ id }) => {
  receipts.all = receipts.all.filter((one) => one.id !== id);
  return { id };
};

// RF-RS-67: a QR nobody reads; the visual tests play the phone with a «mock-phone» event.
export const newPhoneQr: typeof real.newPhoneQr = () =>
  qrPath(phoneLink.of("https://ejemplo.com/", "codigo-inventado-de-prueba-000000"));
export const endPhoneQr: typeof real.endPhoneQr = () => undefined;
export const listenPhone: typeof real.listenPhone = (employeeId, listener) => {
  const link = (): void => {
    linkPhoneOf(employeeId);
    listener("linked");
  };
  document.addEventListener("mock-phone", link);
  return () => document.removeEventListener("mock-phone", link);
};
export const unlinkPhone: typeof real.unlinkPhone = async ({ employeeId, phoneId }) => {
  unlinkPhoneOf(employeeId, phoneId);
  return { id: phoneId };
};
