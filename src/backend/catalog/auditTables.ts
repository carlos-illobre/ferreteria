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
      supplier_price_e4: "Precio del proveedor",
      quantity_note: "Cantidad",
      offer_price_e4: "Precio de oferta",
      offer_until_day: "Oferta hasta",
      unit: "Unidad de venta",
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
      linked_product_id: "Producto vinculado",
      created_at: "Creado",
    },
  },
  // S4 UI-18: the unit and the state as Productos says them.
  values: { unit: saleUnitNames, status: productStatusNames },
  targetsOf: (row) => [{ kind: "product", id: String(row["id"]), name: String(row["name"]) }],
  ignore: ["catalog_version", "search_text"],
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
    },
  },
  targetsOf: () => [],
};

export const auditTables = { product, product_barcode: productBarcode };
