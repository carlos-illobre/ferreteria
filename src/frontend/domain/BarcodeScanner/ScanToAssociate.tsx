// CU-06 RF-VE-01 RF-VE-10 RF-US-06
import type { JSX } from "preact";
import { saveWithUndo } from "@lib/ui/index";
import type { Product } from "@shared/sell/types";
import { barcodeGroups } from "../BarcodeText/barcodeGroups";
import type { CameraSample } from "../CameraSample/CameraSample";
import { ScanDialog } from "./ScanDialog";

export interface ScanToAssociateProps {
  product: Product;
  sample: CameraSample | null;
  phoneOwner: string | null;
  onSave: (code: string | null) => void;
  onClose: () => void;
}

// «Actualizar el código de barras» (RF-VE-10): the code read stays with this product, with «Deshacer».
export const ScanToAssociate = ({ product, onSave, onClose, ...scan }: ScanToAssociateProps): JSX.Element => {
  const onRead = (code: string): void => {
    const text = `Se asoció el código ${barcodeGroups(code).join(" ")} a «${product.name}»`;
    saveWithUndo({ save: onSave, before: product.barcode, after: code, text, isOk: true });
    onClose();
  };
  return <ScanDialog {...scan} onRead={onRead} onClose={onClose} />;
};
