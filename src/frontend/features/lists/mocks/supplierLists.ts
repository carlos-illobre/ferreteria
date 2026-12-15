import type { SupplierList } from "@shared/lists/types";

// docs/ux/maqueta lists.html L: the three suppliers of the samples, ERPA just imported.
export const supplierLists: SupplierList[] = [
  {
    supplier: "ERPA",
    file: "Lista ERPA diciembre.xlsx",
    importedAt: "Hoy, 09:12",
    productCount: 729,
    offerCount: 4,
    vat: { label: "Sin IVA", source: "lo dice la planilla" },
    state: "new",
  },
  {
    supplier: "3GE",
    file: "3GE_precios_1225.xlsx",
    importedAt: "02/12",
    productCount: 2167,
    offerCount: 0,
    vat: { label: "Sin IVA", source: "dato del proveedor" },
    state: "current",
  },
  {
    supplier: "IXNOVA",
    file: "IXNOVA lista 48.xlsx",
    importedAt: "25/11",
    productCount: 4109,
    offerCount: 2,
    vat: { label: "Sin IVA", source: "respondido al importar" },
    state: "current",
  },
];

// ?case=pending: a file no reader knows; ?case=rejected: one two readers recognise.
export const pendingList: SupplierList = {
  supplier: null,
  file: "Lista Pinturas Sur 12-2025.xls",
  importedAt: "Hoy, 10:40",
  productCount: 0,
  offerCount: 0,
  vat: null,
  state: "pending",
};

export const rejectedList: SupplierList = {
  supplier: null,
  file: "precios_nuevos.csv",
  importedAt: "Hoy, 10:52",
  productCount: 0,
  offerCount: 0,
  vat: null,
  state: "rejected",
};

// The first list imported on an empty screen (lineamientos «Planillas»).
export const firstList: SupplierList = {
  supplier: "3GE",
  file: "Lista 3GE diciembre.xlsx",
  importedAt: "Hoy, 10:05",
  productCount: 2180,
  offerCount: 0,
  vat: { label: "Sin IVA", source: "lo dice la planilla" },
  state: "new",
};
