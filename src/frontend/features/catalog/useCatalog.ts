// CU-06: the screen's store, read by any of its pieces.
import { useStore } from "@lib/store/useStore";
import { CatalogContext, type CatalogStore } from "./CatalogContext";

export const useCatalog = (): CatalogStore => useStore(CatalogContext);
