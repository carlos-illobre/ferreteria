// CU-26 RF-RS-34 ADR-0061 §5: the PDF an issued or voided receipt keeps, and its pages as pictures. Nothing of it stays once the receipt is
// left (RF-RS-49).
import { useEffect } from "preact/hooks";
import { pdfPages } from "@lib/pdf/pdfPages";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import type { ReceiptData } from "@shared/payslips/types";
import { getReceiptPdf } from "../api";

export interface ReceiptPdf {
  file: Blob;
  // Their addresses, both copies; null when this device could not draw them.
  pages: string[] | null;
}

// Undefined while it loads. Voided, it is another PDF: the one before is not shown any more.
export const useReceiptPdf = ({ id, status }: ReceiptData): ReceiptPdf | undefined => {
  const load = async (): Promise<ReceiptPdf & { of: string }> => {
    const file = await getReceiptPdf(id);
    const pictures = await pdfPages(file).catch(() => null);
    return { of: status, file, pages: pictures && pictures.map((one) => URL.createObjectURL(one)) };
  };
  const loaded = useLoaded(load, [id, status]);
  useEffect(() => () => loaded?.pages?.forEach((page) => URL.revokeObjectURL(page)), [loaded]);
  return loaded?.of === status ? loaded : undefined;
};
