// RNF-30, ADR-0043 §5: how far reading a supplier's sheet may go, from securityLimits. A sheet is at most
// sheetBytes (fileKinds), but an .xlsx is a zip, and a small zip can unpack to gigabytes: its contents may not unpack
// to more than sheetUnzippedBytes nor to more than sheetUnzippedRatio times the file. The reading runs apart with its
// own memory and time, and a sheet has at most sheetRows rows (RNF-20 products.total ≤ 50.000).
import { securityLimits } from "@shared/security/securityLimits";

export interface SheetLimits {
  unzippedBytes: number;
  unzippedRatio: number;
  heapMb: number;
  timeoutMs: number;
  rows: number;
  // ADR-0059 §6: only of a file opened to be seen.
  columns: number;
  cells: number;
  cellLetters: number;
}

export const sheetLimits: SheetLimits = {
  unzippedBytes: securityLimits.sheetUnzippedBytes,
  unzippedRatio: securityLimits.sheetUnzippedRatio,
  heapMb: securityLimits.sheetReaderMb,
  timeoutMs: securityLimits.sheetReaderSeconds * 1000,
  rows: securityLimits.sheetRows,
  columns: securityLimits.sheetColumns,
  cells: securityLimits.sheetCells,
  cellLetters: securityLimits.sheetCellLetters,
};
