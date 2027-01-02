// CU-05, ADR-0025: what the invented price lists are made of: prices, packs and barcodes that are always the same for a
// seed, and a sheet with its formats. Nothing here comes from a supplier's list.
import XLSX from "xlsx";

// Always the same «random» number for a seed, from 0 to 1.
export const noise = (seed) => {
  const wave = Math.sin(seed * 12.9898 + 4.1414) * 43758.5453;
  return wave - Math.floor(wave);
};

export const rounded = (value, decimals) => Math.round(value * 10 ** decimals) / 10 ** decimals;

// EAN-13 of the range GS1 keeps for internal use (it starts with 20), with its check digit.
export const internalBarcode = (number) => {
  const digits = `20${String(number).padStart(10, "0")}`;
  const sum = [...digits].reduce((total, digit, at) => total + Number(digit) * (at % 2 ? 3 : 1), 0);
  return `${digits}${(10 - (sum % 10)) % 10}`;
};

// formats: the number format of each column; merged: the rows whose text goes over all their columns.
export const sheetOf = (rows, { widths, formats = {}, merged = [] }) => {
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  for (const [column, format] of Object.entries(formats))
    for (let row = 0; row < rows.length; row += 1) {
      const cell = sheet[`${column}${row + 1}`];
      if (cell?.t === "n") cell.z = format;
    }
  if (widths) sheet["!cols"] = widths.map((wch) => ({ wch }));
  if (merged.length > 0)
    sheet["!merges"] = merged.map(([r, last]) => ({ s: { r, c: 0 }, e: { r, c: last } }));
  return sheet;
};
