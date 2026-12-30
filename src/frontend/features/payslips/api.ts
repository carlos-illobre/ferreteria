// CU-26 RF-RS-07 to RF-RS-11 RF-RS-21 RF-RS-57 RF-RS-59 to RF-RS-63: the data of Recibos de sueldo against the backend (ADR-0028);
// mocks/api.ts has the same exports.
import { qrPath } from "@domain/QrCode/qrPath";
import type { QrDrawing } from "@domain/QrCode/qrDrawing";
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { http } from "@lib/http/http";
import type { MailState } from "@modules/mailer/shared/types";
import { phoneLink } from "@shared/payslips/phoneLink";
import type { ServerEvents } from "@shared/events/types";
import type { WorkedExtra } from "@modules/payslip/shared/payrollViews";
import type {
  BusinessDetail,
  ChangeEmail,
  CorrectLine,
  EmployeeData,
  IssueReceipt,
  MailReceipt,
  MarkSigned,
  PhoneCode,
  UnlinkPhone,
  PendingRow,
  PeopleData,
  MakeReceipts,
  ReceiptData,
  ReceiptRef,
  ReceiptsData,
  SaveAmounts,
  SaveNews,
  SaveBusiness,
  SavedRef,
  SaveEmployee,
  SaveLogo,
  SaveScale,
  SaveSetting,
  ScaleData,
  VoidReceipt,
} from "@shared/payslips/types";

export const getPeople = (): Promise<PeopleData> => http.get("/api/payslips/people");
export const getEmployee = (id: string): Promise<EmployeeData> =>
  http.get(`/api/payslips/employee/${encodeURIComponent(id)}`);
export const getBusiness = (id: string): Promise<BusinessDetail> =>
  http.get(`/api/payslips/business/${encodeURIComponent(id)}`);
// month: of a receipt; without it, each employee's in the first month they have none of.
export const getPending = (month?: string): Promise<PendingRow[]> =>
  http.get(`/api/payslips/pending${month ? `/${month}` : ""}`);
export const getReceipts = (): Promise<ReceiptsData> => http.get("/api/payslips/receipts");
export const getReceipt = (id: string): Promise<ReceiptData> =>
  http.get(`/api/payslips/receipt/${encodeURIComponent(id)}`);
// RF-RS-34: as it was kept when it was issued or voided.
export const getReceiptPdf = (id: string): Promise<Blob> =>
  http.getFile(`/api/payslips/receipt/${encodeURIComponent(id)}/pdf`);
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

// CU-26 ADR-0061 §4: the receipts, step by step.
export const makeReceipts = (asked: MakeReceipts, key: string): Promise<{ ids: string[] }> =>
  http.post("/api/payslips/receipts/make", asked, key);
export const saveNews = (asked: SaveNews, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/receipt/news", asked, key);
export const saveAmounts = (asked: SaveAmounts, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/receipt/amounts", asked, key);
export const correctLine = (asked: CorrectLine, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/receipt/correct", asked, key);
export const recalculate = (ref: ReceiptRef, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/receipt/recalculate", ref, key);
export const sendToReview = (ref: ReceiptRef, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/receipt/review", ref, key);
export const backToDraft = (ref: ReceiptRef, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/receipt/draft", ref, key);
export const approveReceipt = (ref: ReceiptRef, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/receipt/approve", ref, key);
export const issueReceipt = (asked: IssueReceipt, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/receipt/issue", asked, key);
export const markSigned = (asked: MarkSigned, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/receipt/sign", asked, key);
// RF-RS-36: to the address on the screen. The answer comes once Google said something, or did not.
export const mailReceipt = (asked: MailReceipt, key: string): Promise<{ id: string; state: MailState }> =>
  http.post("/api/payslips/receipt/mail", asked, key);
export const voidReceipt = (asked: VoidReceipt, key: string): Promise<SavedRef> =>
  http.post("/api/payslips/receipt/void", asked, key);
export const deleteDraft = (ref: ReceiptRef, key: string): Promise<{ id: string }> =>
  http.post("/api/payslips/receipt/delete", ref, key);

// RF-RS-67 ADR-0063: the QR that links an employee's phone, drawn; it serves once.
let ending: Promise<unknown> = Promise.resolve();
export const newPhoneQr = async (employeeId: string): Promise<QrDrawing> => {
  // Opened again at once: the end of the one before must not reach the server after this one.
  await ending;
  const { code } = await http.post<PhoneCode>("/api/payslips/phone/new", { employeeId });
  return qrPath(phoneLink.of(new URL(import.meta.env.BASE_URL, location.origin).href, code));
};
// Its window was closed: the QR ends with it. Sent once and without asking to confirm: if it does not arrive, the QR ends by itself in 2 minutes.
export const endPhoneQr = (employeeId: string): void => {
  ending = http.postLasting("/api/payslips/phone/close", { employeeId }).catch(() => undefined);
};
export type PhoneStep = ServerEvents["employeePhone"]["step"];
// What the phone does with it. Returns the function that stops listening.
export const listenPhone = (employeeId: string, listener: (step: PhoneStep) => void): (() => void) =>
  listenServerEvent<ServerEvents["employeePhone"]>("employeePhone", ({ employeeId: of, step }) => {
    if (of === employeeId) listener(step);
  });
export const unlinkPhone = (asked: UnlinkPhone, key: string): Promise<{ id: string }> =>
  http.post("/api/payslips/phone/unlink", asked, key);
