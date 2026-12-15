// CU-06 RF-VE-01 RF-VE-10 RF-IN-11 RF-LP-08
import type { JSX } from "preact";
import { useViewport } from "@lib/ui/index";
import { ProductCameraLayers } from "@domain/ProductCamera/ProductCameraLayers";
import type { Product } from "@shared/sell/types";
import { getProductSample, getScanSample } from "../api";
import { useCatalog } from "../useCatalog";

const useProductOf = (id: string | null): Product | undefined =>
  useCatalog().products.value.find((product) => product.id === id);

// The windows Productos opens over the list: scan (an unknown code is associated first, RF-VE-10), and a
// product's barcode and photo.
export const CatalogLayers = (): JSX.Element => {
  const catalog = useCatalog();
  const isPhone = useViewport().isPhone.value;
  const barcodeOf = useProductOf(catalog.barcodeId.value);
  const photoOf = useProductOf(catalog.photoId.value);
  const products = catalog.products.value;
  return (
    <ProductCameraLayers
      phoneOwner={catalog.data.phoneOwner}
      sampleOf={getProductSample}
      scan={
        catalog.isScanning.value
          ? {
              products,
              sample: getScanSample(products),
              onFound: (product) => catalog.showFound(product, isPhone),
              onClose: () => (catalog.isScanning.value = false),
            }
          : null
      }
      barcode={barcodeOf ? { product: barcodeOf, onClose: () => (catalog.barcodeId.value = null) } : null}
      photo={photoOf ? { product: photoOf, onClose: () => (catalog.photoId.value = null) } : null}
      onSaveBarcode={(product, code) => catalog.saveBarcode(product.id, code)}
      onSavePhoto={(product, photoUrl) => catalog.savePhoto(product.id, photoUrl)}
    />
  );
};
