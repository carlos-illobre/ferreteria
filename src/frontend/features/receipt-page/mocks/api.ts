// The mock server of the page of an employee's receipts (ADR-0046): a code or a token that says «vencido» does not serve.
import receiptPdf from "@domain/mocks/receipt.pdf?url";
import { HttpError } from "@lib/http/HttpError";
import type * as real from "../api";

const refuse = (said: string, code: string): void => {
  if (said.includes("vencido")) throw new HttpError({ kind: "saveFailed", status: 403, code, message: code });
};

export const readCode: typeof real.readCode = async (code) => {
  refuse(code, "phone_code_gone");
  return { employee: "Ana Ejemplo", business: "El Tornillo Contento", ticket: "", options: {} };
};
export const savePhone: typeof real.savePhone = async () => undefined;
export const getReceipt: typeof real.getReceipt = async (token) => {
  refuse(token, "receipt_closed");
  return { file: await (await fetch(receiptPdf)).blob(), until: "2027-02-03" };
};
