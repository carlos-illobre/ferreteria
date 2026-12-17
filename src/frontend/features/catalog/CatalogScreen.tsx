// CU-06 CU-07 CU-08 RF-VE-01 RF-VE-02 RF-VE-10 RF-IN-14 RF-IN-11 RF-PR-01 RF-PR-02 RF-PR-03 RF-PR-04 RF-LP-08 RF-LP-13 RF-LP-15 RF-LP-17
import type { JSX } from "preact";
import { useLoaded } from "@lib/store/useLoaded";
import { useViewport } from "@lib/ui/index";
import { deviceRows, syncCatalog } from "@domain/DeviceCatalog/deviceCatalog";
import { useDeviceCatalog } from "@domain/DeviceCatalog/useDeviceCatalog";
import { getCatalogData } from "./api";
import { catalogActions } from "./catalogActions";
import { CatalogContext, type CatalogStore } from "./CatalogContext";
import { CatalogDesktop } from "./components/CatalogDesktop";
import { CatalogLayers } from "./components/CatalogLayers";
import { CatalogPhone } from "./components/CatalogPhone";
import { createCatalog } from "./createCatalog";

// ADR-0029: the products are the device's catalog; the first time, the screen waits for them to arrive.
const loadCatalog = async (): Promise<CatalogStore> => {
  const [data] = await Promise.all([getCatalogData(), deviceRows.value.length ? null : syncCatalog()]);
  const store = createCatalog(data, deviceRows);
  return { ...store, ...catalogActions(store) };
};

// Productos: find a product, see its price explained and add it to the sale.
export const CatalogScreen = (): JSX.Element | null => {
  const catalog = useLoaded(loadCatalog);
  useDeviceCatalog();
  const isPhone = useViewport().isPhone.value;
  if (!catalog) return null;
  return (
    <CatalogContext.Provider value={catalog}>
      {isPhone ? <CatalogPhone /> : <CatalogDesktop />}
      <CatalogLayers />
    </CatalogContext.Provider>
  );
};
