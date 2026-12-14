// CU-07 CU-08 RF-VE-10 RF-IN-06 RF-IN-07 RF-IN-08 RF-IN-11
import type { JSX } from "preact";
import { ScanToAssociate } from "@domain/BarcodeScanner/ScanToAssociate";
import { PhotoFlow } from "@domain/ProductPhoto/PhotoFlow";
import { StockPlaceDialog } from "@domain/StockPlace/StockPlaceDialog";
import { WriteOffDialog } from "@domain/WriteOff/WriteOffDialog";
import { getProductSample } from "../api";
import { useProduct } from "../useProduct";

// The camera's windows: one more barcode, and the photo.
const CameraLayers = (): JSX.Element => {
  const state = useProduct();
  const { product } = state.file.value;
  return (
    <>
      {state.isAssociating.value && (
        <ScanToAssociate
          product={product}
          sample={getProductSample(product)}
          phoneOwner={state.data.phoneOwner}
          onSave={state.saveBarcode}
          onClose={() => (state.isAssociating.value = false)}
        />
      )}
      {state.isTakingPhoto.value && (
        <PhotoFlow
          product={product}
          sample={getProductSample(product)}
          onSave={state.savePhoto}
          onClose={() => (state.isTakingPhoto.value = false)}
        />
      )}
    </>
  );
};

// The windows the product's screen opens: where it is and its minimum, a write-off, the camera's.
export const ProductLayers = (): JSX.Element => {
  const state = useProduct();
  const { product, location, minStock } = state.file.value;
  return (
    <>
      {state.isPlacing.value && (
        <StockPlaceDialog
          product={product}
          place={{ location, minStock }}
          onSave={state.savePlace}
          onClose={() => (state.isPlacing.value = false)}
        />
      )}
      {state.isWritingOff.value && (
        <WriteOffDialog
          product={product}
          onSave={(writeOff) => state.writeOff(writeOff, false)}
          onUndo={(writeOff) => state.writeOff(writeOff, true)}
          onClose={() => (state.isWritingOff.value = false)}
        />
      )}
      <CameraLayers />
    </>
  );
};
