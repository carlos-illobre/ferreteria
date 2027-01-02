// The mock backend of a product's row (ADR-0046, RF-LP-23 RF-LP-24), in memory: any product has its row; the ids of productRows, the other
// cases: twice in the sheet, not there, without its file and «sin actualizar».
import type { PriceDoubt, ProductRow, ReportPrice, SettlePrice } from "@shared/lists/productRowTypes";

const cell = (
  [column, title, text]: [number, string, string],
  datum: ProductRow["rows"][number]["cells"][number]["datum"] = null,
): ProductRow["rows"][number]["cells"][number] => ({
  ...{ column, title, text, datum },
  isNumber: /^[\d.,%$ ]+$/.test(text),
});

const row = (number: number, price: string): ProductRow["rows"][number] => ({
  ...{ tab: "Principal", row: number },
  cells: [
    cell([2, "Producto_id", "LLV AJ P6"], "code"),
    cell([3, "Marca_Id", "BULIT"]),
    cell([8, "Descripcion", 'LLAVE AJUSTABLE PROFESIONAL 6" SERIE 700'], "name"),
    cell([9, "ListaPrecio", price], "price"),
    cell([10, "PrecioSugerido", "15.157,00"]),
  ],
});

const found: ProductRow = {
  ...{ supplier: "ERPA", list: { file: "Lista ERPA diciembre.xlsx", day: "11/12/2026" }, state: "found" },
  ...{ rows: [row(214, "9.420,10")], hiddenColumns: 0, isGone: false, keptSince: null, waiting: null },
  ...{ sheetId: "erpa", fileUrl: "/api/files/erpa-diciembre.xlsx", doubt: null },
};

const productRows: Record<string, ProductRow> = {
  twice: { ...found, rows: [row(214, "9.420,10"), row(388, "9.980,00")] },
  notFound: { ...found, state: "notFound", rows: [], isGone: true },
  noFile: { ...found, state: "noFile", rows: [], sheetId: null, fileUrl: null },
  kept: {
    ...{ ...found, keptSince: "02/11/2026", hiddenColumns: 2 },
    waiting: { file: "Lista ERPA enero.xlsx", uploadedAt: "Hoy, 10:00" },
  },
};

const doubts = new Map<string, PriceDoubt>();

const rowOf = (productId: string): ProductRow => ({
  ...(productRows[productId] ?? found),
  doubt: doubts.get(productId) ?? null,
});

export const getProductRow = async (productId: string): Promise<ProductRow> => rowOf(productId);

// The mocks keep no files.
export const getRowFile: (url: string, name: string) => void = () => undefined;

export const reportPrice: (report: ReportPrice, key: string) => Promise<PriceDoubt> = async ({
  productId,
  note = null,
}) => {
  const doubt = doubts.get(productId) ?? { by: "Usuario de prueba", when: "Hoy, 10:04", note };
  doubts.set(productId, doubt);
  return doubt;
};

export const settlePrice: (settled: SettlePrice, key: string) => Promise<ProductRow> = async ({
  productId,
}) => {
  doubts.delete(productId);
  return rowOf(productId);
};
