import { useStore } from "@lib/store/useStore";
import { CatalogContext, type CatalogStore } from "./CatalogContext";

export const useCatalog = (): CatalogStore => useStore(CatalogContext);
