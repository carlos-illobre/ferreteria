// CU-09 CU-06 RF-VE-01 RF-VE-10 RF-IN-11
import type { JSX } from "preact";
import { ScanToAssociate } from "@domain/BarcodeScanner/ScanToAssociate";
import { ScanToFind } from "@domain/BarcodeScanner/ScanToFind";
import { PhotoFlow } from "@domain/ProductPhoto/PhotoFlow";
import type { Product } from "@shared/sell/types";
import { getProductSample, getScanSample } from "../api";
import { isSellable } from "../isSellable";
import { useSell } from "../useSell";
import { LineDetail } from "./LineDetail";

const useProduct = (id: string | null): Product | undefined =>
  useSell().products.value.find((product) => product.id === id);

// CU-09 step 2: what is read is added to the sale; an unknown code is associated first (RF-VE-10).
const Scan = (): JSX.Element => {
  const sell = useSell();
  return (
    <ScanToFind
      products={sell.products.value.filter(isSellable)}
      sample={getScanSample(sell.products.value)}
      phoneOwner={sell.data.phoneOwner}
      onFound={sell.addProduct}
      onSaveBarcode={(product, code) => sell.saveBarcode(product.id, code)}
      onClose={() => (sell.isScanning.value = false)}
    />
  );
};

// The windows Vender opens over the sale (T3): scan, the product's data, its barcode and its photo.
export const SellLayers = (): JSX.Element => {
  const sell = useSell();
  const barcodeOf = useProduct(sell.barcodeId.value);
  const photoOf = useProduct(sell.photoId.value);
  return (
    <>
      {sell.isScanning.value && <Scan />}
      <LineDetail />
      {barcodeOf && (
        <ScanToAssociate
          product={barcodeOf}
          sample={getProductSample(barcodeOf)}
          phoneOwner={sell.data.phoneOwner}
          onSave={(code) => sell.saveBarcode(barcodeOf.id, code)}
          onClose={() => (sell.barcodeId.value = null)}
        />
      )}
      {photoOf && (
        <PhotoFlow
          key={photoOf.id}
          product={photoOf}
          sample={getProductSample(photoOf)}
          onSave={(photoUrl) => sell.savePhoto(photoOf.id, photoUrl)}
          onClose={() => (sell.photoId.value = null)}
        />
      )}
    </>
  );
};
