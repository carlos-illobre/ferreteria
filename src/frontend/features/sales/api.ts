// CU-10 RF-VE-05 RF-VE-08 RF-VE-09 RF-VE-12 RF-VE-13 CU-18: Ventas del día y caja against the backend (ADR-0028);
// mocks/api.ts has the same exports.
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { http } from "@lib/http/http";
import { type OnStage, readPhoto } from "@domain/ReceiptUpload/readPhoto";
import type {
  AccountPaid,
  CashClose,
  CashOpening,
  ChangeOpening,
  CloseCash,
  DayCash,
  DaySale,
  NotebookLine,
  NotebookPage,
  OpenCash,
  PaperSales,
  ReadNotebook,
  ReturnSale,
  SalesData,
  SalesDay,
  VoidSale,
} from "@shared/sales/types";

export { discardReading } from "@domain/ReceiptUpload/discardReading";

export type { SalesData };

export const getSalesData = (): Promise<SalesData> => http.get("/api/sales/sales");

// RF-VE-12: another day; today without a date.
export const getSalesDay = async (date?: string): Promise<SalesDay> =>
  date ? http.get(`/api/sales/day?date=${date}`) : (await getSalesData()).day;

// RF-VE-08: what was paid of a purchase on account, asked when its window opens: a payment may have come meanwhile.
export const getAccountPaid = (saleId: string): Promise<AccountPaid> =>
  http.get(`/api/sales/accountPaid?saleId=${encodeURIComponent(saleId)}`);

export const saveVoid = (body: VoidSale, key: string): Promise<DaySale> =>
  http.post("/api/sales/void", body, key);

export const saveReturn = (body: ReturnSale, key: string): Promise<DaySale> =>
  http.post("/api/sales/return", body, key);

export const saveOpening = (body: OpenCash, key: string): Promise<CashOpening> =>
  http.post("/api/sales/open", body, key);

export const saveChange = (body: ChangeOpening, key: string): Promise<DayCash> =>
  http.post("/api/sales/changeOpening", body, key);

// RF-VE-13: another device sold, which may have opened or closed the cash register. Also when the channel was cut meanwhile.
export const onSaleRecorded = (listener: () => void): (() => void) =>
  listenServerEvent("saleRecorded", listener, { onMissed: listener });

export const saveClose = (body: CloseCash, key: string): Promise<CashClose> =>
  http.post("/api/sales/close", body, key);

export const reopenCash = (day: string, key: string): Promise<{ day: string }> =>
  http.post("/api/sales/reopen", { day }, key);

const emptyPage: NotebookPage = { head: "", day: null, lines: [] };

// ADR-0034: the photo shrunk and read; each line linked to the catalog and the customers. Not read (no AI chosen,
// RF-GE-10): an empty page, which the seller types by hand. onStage sees each line as it is read (ADR-0034 §9).
export const readNotebookPage = async (
  photo: Blob,
  onStage: OnStage<NotebookLine>,
): Promise<ReadNotebook> => {
  const { readingId, document } = await readPhoto<NotebookPage, NotebookLine>(
    "/api/sales/readNotebook",
    photo,
    onStage,
  );
  return { ...(document ?? emptyPage), readingId };
};

export const savePaperSales = (body: PaperSales, key: string): Promise<{ saleIds: string[] }> =>
  http.post("/api/sales/paper", body, key);

// The count starts empty: it is typed.
export const countedSample: (expected: number, isCash: boolean) => number | null = () => null;
