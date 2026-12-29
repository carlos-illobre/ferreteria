// RF-LP-19: Productos while the device's catalog arrives for the first time: the finders' notice in place of
// the list (features/catalog CatalogEmpty).
import { signal } from "@preact/signals";
import type { JSX } from "preact";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import type { CatalogPrep } from "@domain/ProductFinder/catalogPrep";
import { catalogActions } from "@features/catalog/catalogActions";
import { CatalogContext } from "@features/catalog/CatalogContext";
import { CatalogDesktop } from "@features/catalog/components/CatalogDesktop";
import { CatalogPhone } from "@features/catalog/components/CatalogPhone";
import { createCatalog } from "@features/catalog/createCatalog";
import type { Product } from "@shared/sell/types";

const Catalog = ({ prep }: { prep: CatalogPrep }): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const data = {
    suppliers: [],
    total: null,
    settings: { markups: [] },
    query: "",
    supplier: null,
    openId: null,
  };
  const catalog = createCatalog(data, {
    products: signal<Product[]>([]),
    prep: signal(prep),
    ranks: signal(new Map()),
  });
  return (
    <CatalogContext.Provider value={{ ...catalog, ...catalogActions(catalog) }}>
      {isPhone ? <CatalogPhone /> : <CatalogDesktop />}
    </CatalogContext.Provider>
  );
};

// Halfway through the first download.
export const CatalogPrepSample = (): JSX.Element => <Catalog prep={{ percent: 45, isStopped: false }} />;

// The connection dropped: it goes on by itself when it comes back.
export const CatalogPrepStoppedSample = (): JSX.Element => (
  <Catalog prep={{ percent: 62, isStopped: true }} />
);
