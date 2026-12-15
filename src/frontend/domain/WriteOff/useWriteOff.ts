// CU-08 CU-11 RF-IN-08 RF-IN-12
import { useState } from "preact/hooks";
import { formatDecimal } from "@lib/format/formatDecimal";
import { showToast } from "@lib/ui/index";
import type { WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { unitLabel } from "../StockLabel/unitLabel";

const OTHER_REASON = "Otro";

interface WriteOffProps {
  product?: Product | undefined;
  onSave: (writeOff: WriteOff) => void;
  onUndo: (writeOff: WriteOff) => void;
  onClose: () => void;
}

const toastOf = (writeOff: WriteOff, unit: string, onUndo: () => void): void => {
  const amount = `${formatDecimal(writeOff.quantity)} ${unit}`;
  const undo = (): void => {
    onUndo();
    showToast({ text: `Volvieron ${amount} al stock`, icon: "undo-2" });
  };
  showToast({ text: `Se dio de baja ${amount} · ${writeOff.reason}`, isOk: true, onUndo: undo });
};

export interface WriteOffState {
  product: Product | undefined;
  setProduct: (product: Product) => void;
  quantity: number;
  setQuantity: (quantity: number) => void;
  reason: string;
  setReason: (reason: string) => void;
  // «Otro»: the reason is written.
  isOther: boolean;
  other: string;
  setOther: (other: string) => void;
  unit: string;
  canSave: boolean;
  save: () => void;
}

// The dialog's state: which product, how many and why; save closes it and offers «Deshacer».
export const useWriteOff = ({ onSave, onUndo, onClose, ...props }: WriteOffProps): WriteOffState => {
  const [product, setProduct] = useState(props.product);
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState("Rota");
  const [other, setOther] = useState("");
  const isOther = reason === OTHER_REASON;
  const why = isOther ? other.trim() : reason;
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
    ...{ isOther, other, setOther, unit, canSave, save },
  };
};
