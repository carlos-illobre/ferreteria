// ADR-0025 §1: the common model of a supplier's list once a parser read it, whatever the format; the import
// compares it with the catalog. Units in the names (ADR-0023): prices in ten-thousandths of a peso, VAT in
// hundredths of a percent.
import type { SaleUnit } from "@shared/sell/types";

export interface ParsedList {
  // The supplier the parser declares (RF-LP-03).
  supplier: string;
  // Whether the prices include VAT; null when the file does not say, so the user is asked (RF-LP-06).
  isWithVat: boolean | null;
  products: {
    code: string;
    name: string;
    brand: string | null;
    presentation: string | null;
    barcodes: string[];
    // Bought by the box, sold by the unit (RF-IN-09).
    unitsPerPack: number | null;
    listPriceE4: number;
    supplierPriceE4: number | null;
    // RF-LP-05: null when the list does not say it: the product takes the one of Administración (RF-PR-16), never a fixed one.
    vatRateE2: number | null;
    // The quantity discount as the list writes it (RF-LP-13).
    quantityNote: string | null;
    offerPriceE4: number | null;
    offerUntilDay: string | null;
    unit: SaleUnit | null;
    // The sheet of the file the row comes from.
    sheet: string;
  }[];
  // Rows that look like products but could not be read (RF-AN-03, threshold badRows).
  unreadRows: number;
}
