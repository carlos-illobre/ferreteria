import { createContext } from "preact";
import type { CatalogActions } from "./catalogActions";
import type { Catalog } from "./createCatalog";

export type CatalogStore = Catalog & CatalogActions;

// The products and their filters, for every piece of Productos (read it with useCatalog).
export const CatalogContext = createContext<CatalogStore | null>(null);
