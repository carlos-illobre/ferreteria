// CU-08 CU-11 RF-IN-08 RF-IN-12
import { useState } from "preact/hooks";
import type { WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { otherProblems } from "../ReasonPicker/otherProblems";
import { reasonText } from "../ReasonPicker/reasonText";
import { unitLabel } from "../StockLabel/unitLabel";

interface WriteOffProps {
  product?: Product | undefined;
  onSave: (writeOff: WriteOff) => void;
  onClose: () => void;
}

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
  problems: FormProblem[];
  save: () => void;
}

export const writeOffIds = { product: "write-off-product", why: "write-off-why" };

// The dialog's form: which product, how many and why; save closes it and hands it to the screen.
export const useWriteOff = ({ onSave, onClose, ...props }: WriteOffProps): WriteOffForm => {
  const [product, setProduct] = useState(props.product);
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState("Rota");
  const [other, setOther] = useState("");
  const why = reasonText(reason, other);
  const unit = product ? unitLabel(product) : "un.";
  const save = (): void => {
    if (!product) return;
    onClose();
    onSave({ productId: product.id, quantity, reason: why });
  };
  const problems = [
    ...(product ? [] : [{ id: writeOffIds.product, name: "elegir el producto" }]),
    ...otherProblems(writeOffIds.why, reason, other),
  ];
  return {
    ...{ product, setProduct, quantity, setQuantity, reason, setReason },
    ...{ other, setOther, unit, problems, save },
  };
};
