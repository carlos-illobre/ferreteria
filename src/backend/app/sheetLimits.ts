// RNF-30, ADR-0043 §5: how far reading a supplier's sheet may go. A sheet is at most 20 MB (fileKinds), but an
// .xlsx is a zip, and a small zip can unpack to gigabytes: its contents may not unpack to more than 50 MB nor to
// more than 100 times the file. The reading runs apart with its own memory and time, and a sheet has at most
// 100.000 rows (RNF-20 products.total ≤ 50.000).
export interface SheetLimits {
  unzippedBytes: number;
  unzippedRatio: number;
  heapMb: number;
  timeoutMs: number;
  rows: number;
}

export const sheetLimits: SheetLimits = {
  unzippedBytes: 50 * 1024 * 1024,
  unzippedRatio: 100,
  heapMb: 256,
  timeoutMs: 30_000,
  rows: 100_000,
};
