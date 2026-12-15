// CU-09 CU-06 RF-VE-01 RF-VE-10 RF-IN-11
import type { JSX } from "preact";
import { ProductCameraLayers } from "@domain/ProductCamera/ProductCameraLayers";
import type { Product } from "@shared/sell/types";
import { getProductSample, getScanSample } from "../api";
import { isSellable } from "../isSellable";
import { useSell } from "../useSell";
import { LineDetail } from "./LineDetail";

const useProduct = (id: string | null): Product | undefined =>
  useSell().products.value.find((product) => product.id === id);

// The windows Vender opens over the sale (T3): the product's data, then the camera's over it: scan (what
// is read is added to the sale; an unknown code is associated first, CU-09 step 2, RF-VE-10), a
// product's barcode and its photo.
export const SellLayers = (): JSX.Element => {
  const sell = useSell();
  const barcodeOf = useProduct(sell.barcodeId.value);
  const photoOf = useProduct(sell.photoId.value);
  const scan = {
    products: sell.products.value.filter(isSellable),
    sample: getScanSample(sell.products.value),
    onFound: sell.addProduct,
    onClose: () => (sell.isScanning.value = false),
  };
  return (
    <>
      <LineDetail />
      <ProductCameraLayers
        phoneOwner={sell.data.phoneOwner}
        sampleOf={getProductSample}
        scan={sell.isScanning.value ? scan : null}
        barcode={barcodeOf ? { product: barcodeOf, onClose: () => (sell.barcodeId.value = null) } : null}
        photo={photoOf ? { product: photoOf, onClose: () => (sell.photoId.value = null) } : null}
        onSaveBarcode={(product, code) => sell.saveBarcode(product.id, code)}
        onSavePhoto={(product, photoUrl) => sell.savePhoto(product.id, photoUrl)}
      />
    </>
  );
};
