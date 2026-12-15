// CU-08 CU-11 RF-IN-08 RF-IN-12
import { useState } from "preact/hooks";
import { formatDecimal } from "@lib/format/formatDecimal";
import { showToast } from "@lib/ui/index";
import type { WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { reasonText } from "../ReasonPicker/reasonText";
import { unitLabel } from "../StockLabel/unitLabel";

interface WriteOffProps {
  product?: Product | undefined;
  onSave: (writeOff: WriteOff) => void;
  onUndo: (writeOff: WriteOff) => void;
  onClose: () => void;
}

const toastOf = (writeOff: WriteOff, unit: string, onUndo: () => void): void => {
  const amount = `${formatDecimal(writeOff.quantity)} ${unit}`;
  showToast({
    text: `Se dio de baja ${amount} · ${writeOff.reason}`,
    isOk: true,
    onUndo,
    undoneText: `Volvieron ${amount} al stock`,
  });
};

export interface WriteOffForm {
  product: Product | undefined;
  setProduct: (product: Product) => void;
  quantity: number;
  setQuantity: (quantity: number) => void;
  reason: string;
  setReason: (reason: string) => void;
  // What is written for «Otro».
  other: string;
  setOther: (other: string) => void;
  unit: string;
  canSave: boolean;
  save: () => void;
}

// The dialog's form: which product, how many and why; save closes it and offers «Deshacer».
export const useWriteOff = ({ onSave, onUndo, onClose, ...props }: WriteOffProps): WriteOffForm => {
  const [product, setProduct] = useState(props.product);
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState("Rota");
  const [other, setOther] = useState("");
  const why = reasonText(reason, other);
  const unit = product ? unitLabel(product) : "un.";
  const save = (): void => {
    if (!product || !why) return;
    const writeOff = { productId: product.id, quantity, reason: why };
    onClose();
    onSave(writeOff);
    toastOf(writeOff, unit, () => onUndo(writeOff));
  };
  const canSave = Boolean(product && why);
  return {
    ...{ product, setProduct, quantity, setQuantity, reason, setReason },
    ...{ other, setOther, unit, canSave, save },
  };
};
