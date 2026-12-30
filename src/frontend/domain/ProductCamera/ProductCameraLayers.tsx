// CU-06 RF-VE-01 RF-VE-10 RF-IN-11 ADR-0035
import type { JSX } from "preact";
import type { Product } from "@shared/sell/types";
import type { CameraSample } from "../CameraSample/CameraSample";
import { productSample } from "../CameraSample/productSample";
import { windowsApart } from "../WindowsApart/windowsApart";

const ScanToFind = windowsApart.of(
  () => import("../BarcodeScanner/ScanToFind"),
  (file) => file.ScanToFind,
);
const ScanToAssociate = windowsApart.of(
  () => import("../BarcodeScanner/ScanToAssociate"),
  (file) => file.ScanToAssociate,
);
const PhotoFlow = windowsApart.of(
  () => import("../ProductPhoto/PhotoFlow"),
  (file) => file.PhotoFlow,
);

// Scan to find a product: what is read gives its product; an unknown code is associated first.
export interface ProductCameraScan {
  products: Product[];
  // The simulated camera (mocks mode, CameraSample/scanSample); null: the device's camera.
  sample: CameraSample | null;
  onFound: (product: Product) => void;
  onClose: () => void;
  // RF-SC-35: closes it and goes to the finder.
  onSearch?: () => void;
}

// A window open on one product (its barcode or its photo).
export interface ProductCameraTarget {
  product: Product;
  onClose: () => void;
}

export interface ProductCameraLayersProps {
  // Each window, while open.
  scan?: ProductCameraScan | null | undefined;
  barcode?: ProductCameraTarget | null | undefined;
  photo?: ProductCameraTarget | null | undefined;
  // Stores a product's barcode, read for it or from the scan (an unknown code); returns its «Deshacer».
  onSaveBarcode?: (product: Product, code: string) => () => void;
  // Takes one of a product's codes off it.
  onRemoveBarcode?: (product: Product, code: string) => void;
  onSavePhoto?: (product: Product, photoUrl: string | null) => void;
}

const noop = (): void => undefined;
const notSaved = (): (() => void) => noop;

const Barcode = (props: ProductCameraLayersProps): JSX.Element | null => {
  const { barcode, onSaveBarcode = notSaved, onRemoveBarcode = noop } = props;
  return barcode ? (
    <ScanToAssociate
      product={barcode.product}
      sample={productSample(barcode.product)}
      onSave={(code) => onSaveBarcode(barcode.product, code)}
      onRemove={(code) => onRemoveBarcode(barcode.product, code)}
      onClose={barcode.onClose}
    />
  ) : null;
};

const Photo = ({ photo, onSavePhoto = noop }: ProductCameraLayersProps): JSX.Element | null =>
  photo ? (
    <PhotoFlow
      key={photo.product.id}
      product={photo.product}
      sample={productSample(photo.product)}
      onSave={(photoUrl) => onSavePhoto(photo.product, photoUrl)}
      onClose={photo.onClose}
    />
  ) : null;

// The camera's windows over a screen with products: scan to find, a product's barcode and its photo.
export const ProductCameraLayers = (props: ProductCameraLayersProps): JSX.Element => {
  const { scan, onSaveBarcode = notSaved } = props;
  return (
    <>
      {scan && <ScanToFind {...scan} onSaveBarcode={onSaveBarcode} />}
      <Barcode {...props} />
      <Photo {...props} />
    </>
  );
};
