import { useContext } from "preact/hooks";
import { CatalogContext, type CatalogStore } from "./CatalogContext";

export const useCatalog = (): CatalogStore => useContext(CatalogContext) as CatalogStore;
