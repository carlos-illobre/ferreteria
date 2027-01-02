// The tables a person changes by hand from Productos, a product's screen and Inventario (ADR-0050 §2, §3 and
// §1.2; RF-AU-05): a product (its place, minimum, %, photo and stock) and the barcode associated with it. A product
// row is the product itself, with its name of now; a barcode's names its product only by id (the route adds the
// name). The catalog version and the search text follow from other fields: they are not a change.
import type { ProductStatus } from "@shared/catalog/types";
import type { SaleUnit } from "@shared/sell/types";
import type { AuditTable } from "@backend/app/auditTables";

const saleUnitNames: Record<SaleUnit, string> = { m: "Metro", kg: "Kilo", l: "Litro" };
const productStatusNames: Record<ProductStatus, string> = {
  listed: "A la venta",
  discontinued: "Discontinuado",
  provisional: "Provisorio",
  notForSale: "No vendible",
};

const product: AuditTable = {
  key: ["id"],
  names: {
    table: "Producto",
    fields: {
      id: "Producto",
      supplier_id: "Proveedor",
      code: "Código del proveedor",
      name: "Nombre",
      brand: "Marca",
      presentation: "Presentación",
      units_per_pack: "Unidades por bulto",
      list_price_e4: "Precio de lista",
      is_list_with_vat: "Lista con IVA",
      vat_rate_e2: "IVA",
      is_vat_general: "IVA de Administración",
      supplier_price_e4: "Precio del proveedor",
      quantity_note: "Cantidad",
      offer_price_e4: "Precio de oferta",
      offer_until_day: "Oferta hasta",
      unit: "Unidad de venta",
      unit_content_milli: "Cuánto trae lo que dice la lista",
      sale_step_milli: "Se vende de a",
      status: "Estado",
      stock_milli: "Stock",
      is_counted: "Contado",
      location: "Ubicación",
      min_stock_milli: "Mínimo",
      last_markup_e2: "% de ganancia",
      photo_hash: "Foto",
      thumb_hash: "Foto chica",
      list_sheet: "Hoja de la lista",
      list_row: "Fila de la lista",
      is_price_kept: "Precio sin actualizar",
      is_price_doubted: "Precio en duda",
      linked_product_id: "Producto vinculado",
      created_at: "Creado",
    },
  },
  // S4 UI-18: the unit and the state as Productos says them.
  values: { unit: saleUnitNames, status: productStatusNames },
  targetsOf: (row) => [{ kind: "product", id: String(row["id"]), name: String(row["name"]) }],
  ignore: ["catalog_version", "search_text", "list_cells"],
  notPersonal: [
    "id",
    "supplier_id",
    "code",
    "name",
    "brand",
    "presentation",
    "units_per_pack",
    "list_price_e4",
    "is_list_with_vat",
    "vat_rate_e2",
    "is_vat_general",
    "supplier_price_e4",
    "quantity_note",
    "offer_price_e4",
    "offer_until_day",
    "unit",
    "unit_content_milli",
    "sale_step_milli",
    "status",
    "stock_milli",
    "is_counted",
    "location",
    "min_stock_milli",
    "last_markup_e2",
    "photo_hash",
    "thumb_hash",
    "list_sheet",
    "list_row",
    "is_price_kept",
    "is_price_doubted",
    "linked_product_id",
    "created_at",
  ],
};

const productBarcode: AuditTable = {
  key: ["code"],
  names: {
    table: "Código de barras",
    fields: {
      code: "Código de barras",
      product_id: "Producto",
      is_from_list: "De la lista",
      created_at: "Asociado",
      is_removed: "Quitado",
    },
  },
  targetsOf: () => [],
  notPersonal: ["code", "product_id", "is_from_list", "created_at", "is_removed"],
};

export const auditTables = { product, product_barcode: productBarcode };
