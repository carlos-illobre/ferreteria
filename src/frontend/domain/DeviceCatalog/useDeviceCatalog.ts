// ADR-0029 §3: a screen with a finder catches the device's catalog up when it opens, when it is seen again and
// when the server says «el catálogo cambió»; never in the background (RNF-14).
import { useEffect } from "preact/hooks";
import type { CatalogRow } from "@shared/catalog/types";
import type { CatalogPrep } from "../ProductFinder/catalogPrep";
import { onCatalogChanged } from "./catalogApi";
import { catalogPrep, deviceRows, salesRanks, syncCatalog } from "./deviceCatalog";

export interface DeviceCatalog {
  products: CatalogRow[];
  prep: CatalogPrep | null;
  // RF-VE-14: the place of each product among the best sellers.
  ranks: ReadonlyMap<string, number>;
}

const syncIfSeen = (): void => {
  if (document.visibilityState === "visible") void syncCatalog();
};

export const useDeviceCatalog = (): DeviceCatalog => {
  useEffect(() => {
    void syncCatalog();
    const stop = onCatalogChanged(() => void syncCatalog());
    document.addEventListener("visibilitychange", syncIfSeen);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", syncIfSeen);
    };
  }, []);
  return { products: deviceRows.value, prep: catalogPrep.value, ranks: salesRanks.value };
};
