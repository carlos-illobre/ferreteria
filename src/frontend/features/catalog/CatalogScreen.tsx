// CU-06 CU-07 CU-08 RF-VE-01 RF-VE-02 RF-VE-10 RF-IN-14 RF-IN-11 RF-PR-01 RF-PR-02 RF-PR-03 RF-PR-04 RF-LP-08 RF-LP-13 RF-LP-15 RF-LP-17
import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { useViewport } from "@lib/ui/index";
import { getCatalogData } from "./api";
import { catalogActions } from "./catalogActions";
import { CatalogContext, type CatalogStore } from "./CatalogContext";
import { CatalogDesktop } from "./components/CatalogDesktop";
import { CatalogLayers } from "./components/CatalogLayers";
import { CatalogPhone } from "./components/CatalogPhone";
import { createCatalog } from "./createCatalog";

// Productos: find a product, see its price explained and add it to the sale.
export const CatalogScreen = (): JSX.Element | null => {
  const [catalog, setCatalog] = useState<CatalogStore | null>(null);
  const isPhone = useViewport().isPhone.value;
  // A layout effect: coming back from a product, the data is in before the View Transition captures
  // the screen, so the title can fly into the product's name.
  useLayoutEffect(() => {
    void getCatalogData().then((data) => {
      const store = createCatalog(data);
      setCatalog({ ...store, ...catalogActions(store) });
    });
  }, []);
  if (!catalog) return null;
  return (
    <CatalogContext.Provider value={catalog}>
      {isPhone ? <CatalogPhone /> : <CatalogDesktop />}
      <CatalogLayers />
    </CatalogContext.Provider>
  );
};
