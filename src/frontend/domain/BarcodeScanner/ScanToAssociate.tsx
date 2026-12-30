// CU-06 RF-VE-01 RF-VE-10 RF-US-06
import type { JSX } from "preact";
import { saveWithUndo } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { barcodeGroups } from "../BarcodeText/barcodeGroups";
import { codesOf } from "../BarcodeText/codesOf";
import type { CameraSample } from "../CameraSample/CameraSample";
import { CodesNow } from "./CodesNow";
import { ScanDialog } from "./ScanDialog";

export interface ScanToAssociateProps {
  product: Product;
  sample: CameraSample | null;
  onSave: (code: string | null) => void;
  // Takes one of the codes it has off it.
  onRemove: (code: string) => void;
  onClose: () => void;
}

// «Actualizar el código de barras» (RF-VE-10): the code read stays with this product, with «Deshacer». The ones it
// has are over the camera, to take them off.
export const ScanToAssociate = (props: ScanToAssociateProps): JSX.Element => {
  const { product, onSave, onRemove, onClose, sample } = props;
  const onRead = (code: string): void => {
    const text = `Se asoció el código ${barcodeGroups(code).join(" ")} a «${product.name}»`;
    saveWithUndo({ save: onSave, before: product.barcode, after: code, text, isOk: true });
    onClose();
  };
  const remove = (code: string): void => {
    onRemove(code);
    onClose();
  };
  const ahead = <CodesNow productName={product.name} codes={codesOf(product)} onRemove={remove} />;
  return <ScanDialog sample={sample} ahead={ahead} onRead={onRead} onClose={onClose} />;
};
