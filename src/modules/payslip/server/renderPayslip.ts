// RF-RS-32 to RF-RS-35 ADR-0061 §5: a receipt as a PDF, one A4 sheet for each copy. With the same data and hour, the same file;
// with a password it changes every time, and only stops a casual reader.
import { randomBytes } from "node:crypto";
import PDFDocument from "pdfkit";
import { drawCost } from "./drawCost";
import { drawFoot } from "./drawFoot";
import { drawHeading } from "./drawHeading";
import { drawRows } from "./drawRows";
import { payslipFonts } from "./payslipFonts";
import type { PayslipSheet } from "./payslipSheet";
import { createPen, type Pen } from "./pen";

export interface PrintOptions {
  // What each sheet says it is: «Original, para firmar».
  copies: readonly string[];
  // Across every sheet: «Anulado».
  stamp: string | null;
  // A PNG that checkLogo let through.
  logo: Uint8Array | null;
  madeAt: Date;
  password?: string;
}

// The owner's password would open every receipt if it were always the same: it is random and nobody keeps it.
const lockWith = (password: string | undefined): PDFKit.PDFDocumentOptions =>
  password === undefined
    ? {}
    : { userPassword: password, ownerPassword: randomBytes(32).toString("hex"), pdfVersion: "1.7ext3" };

const createDocument = (
  { month, year, business }: PayslipSheet,
  options: PrintOptions,
): PDFKit.PDFDocument => {
  const doc = new PDFDocument({
    ...{ size: "A4", margin: 0, autoFirstPage: false, ...lockWith(options.password) },
    info: {
      Title: `Recibo de sueldo ${month} ${year}`,
      Author: business.legalName,
      CreationDate: options.madeAt,
    },
  });
  for (const [weight, font] of Object.entries(payslipFonts)) doc.registerFont(weight, font);
  return doc;
};

const drawSheet = (
  pen: Pen,
  payslip: PayslipSheet,
  { copy, logo, stamp }: PrintOptions & { copy: string },
): void => {
  const rowsFrom = drawHeading(pen, payslip, { logo, copy });
  const costFrom = drawRows(pen, payslip, rowsFrom);
  drawFoot(pen, drawCost(pen, payslip, costFrom), { business: payslip.business, stamp });
};

export const renderPayslip = (payslip: PayslipSheet, options: PrintOptions): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    const doc = createDocument(payslip, options);
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });
    doc.on("error", reject);
    for (const copy of options.copies) drawSheet(createPen(doc.addPage()), payslip, { ...options, copy });
    doc.end();
  });
