// RF-RS-32 to RF-RS-35 ADR-0061 §5: a receipt as a PDF, one A4 sheet for each copy, two when it has many lines. With the same data and hour, the same file;
// with a password it changes every time, and only stops a casual reader.
import { randomBytes } from "node:crypto";
import PDFDocument from "pdfkit";
import { checkSheet } from "./checkSheet";
import { drawCost } from "./drawCost";
import { drawFoot } from "./drawFoot";
import { drawHeading } from "./drawHeading";
import { drawAllRows, drawCostRows, drawPayRows, isTwoSheets } from "./drawRows";
import { drawStamp } from "./drawStamp";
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

// One copy: its only sheet, or two with the same heading and signatures: what the business pays, and the pay with the net.
const drawCopy = (
  doc: PDFKit.PDFDocument,
  payslip: PayslipSheet,
  asked: PrintOptions & { copy: string },
): void => {
  const { logo, stamp } = asked;
  const drawSheet = (copy: string, drawBody: (pen: Pen, top: number) => void): void => {
    const pen = createPen(doc.addPage());
    drawBody(pen, drawHeading(pen, payslip, { logo, copy }));
    drawStamp(pen, stamp);
  };
  const drawEnd = (pen: Pen, top: number): void => {
    drawFoot(pen, drawCost(pen, payslip, top), payslip);
  };
  if (!isTwoSheets(payslip)) {
    drawSheet(asked.copy, (pen, top) => {
      drawEnd(pen, drawAllRows(pen, payslip, top));
    });
    return;
  }
  drawSheet(`${asked.copy} · Hoja 1 de 2`, (pen, top) => {
    drawFoot(pen, drawCostRows(pen, payslip, top), payslip);
  });
  drawSheet(`${asked.copy} · Hoja 2 de 2`, (pen, top) => {
    drawEnd(pen, drawPayRows(pen, payslip, top));
  });
};

export const renderPayslip = (payslip: PayslipSheet, options: PrintOptions): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    checkSheet(payslip);
    const doc = createDocument(payslip, options);
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });
    doc.on("error", reject);
    for (const copy of options.copies) drawCopy(doc, payslip, { ...options, copy });
    doc.end();
  });
