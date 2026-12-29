// The copy of the catalog of this device (catalogStore). Mocks mode puts mocks/catalogDb.ts in its place.
import type { CatalogRow } from "@shared/catalog/types";

export { deleteCatalog, readCatalog, writeCatalog, type StoredCatalog } from "./catalogStore";

// What the finders have before the copy is read: nothing on a device (mocks mode: the invented products).
export const firstRows: CatalogRow[] = [];
