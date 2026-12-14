// An EAN-13 as printed on the package: 7 798 4567 7799 1. Other lengths go in one group.
export const barcodeGroups = (code: string): string[] =>
  code.length === 13
    ? [code.slice(0, 1), code.slice(1, 4), code.slice(4, 8), code.slice(8, 12), code.slice(12)]
    : [code];
