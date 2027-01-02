// CU-07 CU-08 RF-VE-10 RF-IN-06 RF-IN-07 RF-IN-08 RF-IN-11
import type { JSX } from "preact";
import { ProductCameraLayers } from "@domain/ProductCamera/ProductCameraLayers";
import { StockPlaceDialog } from "@domain/StockPlace/StockPlaceDialog";
import { WriteOffDialog } from "@domain/WriteOff/WriteOffDialog";
import { useProductRecord } from "../useProductRecord";

// The windows the product's screen opens: where it is and its minimum, a write-off, and the camera's (one
// more barcode, and the photo).
export const ProductLayers = (): JSX.Element => {
  const record = useProductRecord();
  const { product, location, minStock, barcodes } = record.file.value;
  const scanned = { ...product, barcodes: barcodes.map(({ code }) => code) };
  return (
    <>
      {record.isPlacing.value && (
        <StockPlaceDialog
          product={product}
          place={{ location, minStock, unit: product.unit, content: product.content }}
          onSave={record.savePlace}
          onClose={() => (record.isPlacing.value = false)}
        />
      )}
      {record.isWritingOff.value && (
        <WriteOffDialog
          product={product}
          onSave={record.writeOff}
          onClose={() => (record.isWritingOff.value = false)}
        />
      )}
      <ProductCameraLayers
        barcode={
          record.isAssociating.value
            ? { product: scanned, onClose: () => (record.isAssociating.value = false) }
            : null
        }
        photo={
          record.isTakingPhoto.value ? { product, onClose: () => (record.isTakingPhoto.value = false) } : null
        }
        onSaveBarcode={(_, code) => record.saveBarcode(code)}
        onRemoveBarcode={(_, code) => record.removeBarcode(code)}
        onSavePhoto={(_, photoUrl) => record.savePhoto(photoUrl)}
      />
    </>
  );
};
