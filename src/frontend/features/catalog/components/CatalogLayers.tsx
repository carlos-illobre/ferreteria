// CU-06 RF-VE-01 RF-VE-10 RF-IN-11 RF-LP-08
import type { JSX } from "preact";
import { useViewport } from "@lib/ui/index";
import { ScanToAssociate } from "@domain/BarcodeScanner/ScanToAssociate";
import { ScanToFind } from "@domain/BarcodeScanner/ScanToFind";
import { PhotoFlow } from "@domain/ProductPhoto/PhotoFlow";
import type { Product } from "@shared/sell/types";
import { getProductSample, getScanSample } from "../api";
import { useCatalog } from "../useCatalog";
import { SupplierFilter } from "./SupplierFilter";

const useProduct = (id: string | null): Product | undefined =>
  useCatalog().products.value.find((product) => product.id === id);

// What is read shows its product; an unknown code is associated first (RF-VE-10).
const Scan = (): JSX.Element => {
  const catalog = useCatalog();
  const isPhone = useViewport().isPhone.value;
  return (
    <ScanToFind
      products={catalog.products.value}
      sample={getScanSample(catalog.products.value)}
      phoneOwner={catalog.data.phoneOwner}
      onFound={(product) => catalog.showFound(product, isPhone)}
      onSaveBarcode={(product, code) => catalog.saveBarcode(product.id, code)}
      onClose={() => (catalog.isScanning.value = false)}
    />
  );
};

// The windows Productos opens over the list: scan, a product's barcode and photo, the supplier list.
export const CatalogLayers = (): JSX.Element => {
  const catalog = useCatalog();
  const barcodeOf = useProduct(catalog.barcodeId.value);
  const photoOf = useProduct(catalog.photoId.value);
  return (
    <>
      {catalog.isScanning.value && <Scan />}
      {barcodeOf && (
        <ScanToAssociate
          product={barcodeOf}
          sample={getProductSample(barcodeOf)}
          phoneOwner={catalog.data.phoneOwner}
          onSave={(code) => catalog.saveBarcode(barcodeOf.id, code)}
          onClose={() => (catalog.barcodeId.value = null)}
        />
      )}
      {photoOf && (
        <PhotoFlow
          key={photoOf.id}
          product={photoOf}
          sample={getProductSample(photoOf)}
          onSave={(photoUrl) => catalog.savePhoto(photoOf.id, photoUrl)}
          onClose={() => (catalog.photoId.value = null)}
        />
      )}
      <SupplierFilter />
    </>
  );
};
