// ADR-0025 §1: the common model of a supplier's list once a parser read it, whatever the format; the import
// compares it with the catalog. Units in the names (ADR-0023): prices in ten-thousandths of a peso, VAT in
// hundredths of a percent.
import type { SaleUnit } from "@shared/sell/types";

export type ProductDatum =
  | ("code" | "name" | "brand" | "presentation" | "barcodes" | "pack" | "price")
  | ("suggested" | "vat" | "note" | "offer" | "unit");

// A cell of the file: its row as the spreadsheet counts them, from 1, and its column, from 0.
export interface CellPlace {
  tab: string;
  row: number;
  column: number;
}

// The cells an amount was read from, and what it was multiplied by to get the price of each unit in pesos.
export interface AmountPlace {
  cells: CellPlace[];
  scale: number;
}

export interface ProductPlace {
  // Its row in the file, from 1.
  row: number;
  price: AmountPlace | null;
  offer: AmountPlace | null;
  // The columns each datum came from, from 0; none: from a group, another table or the recipe itself.
  columns: Partial<Record<ProductDatum, number[]>>;
  // The cells of other tables (the offers, by the code) each datum came from.
  far: Partial<Record<ProductDatum, CellPlace[]>>;
}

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
    // RF-LP-22: where in it each datum was read; the old readers (parsers/) do not say.
    place?: ProductPlace;
  }[];
  // Rows that look like products but could not be read (RF-AN-03, threshold badRows).
  unreadRows: number;
}
