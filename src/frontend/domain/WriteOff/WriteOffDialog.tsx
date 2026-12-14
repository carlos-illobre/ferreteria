// CU-08 CU-11 RF-IN-08 RF-IN-12 RNF-08
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatDecimal } from "@lib/format/formatDecimal";
import { Button, Field, Input, Overlay, showToast, Stepper, useViewport } from "@lib/ui/index";
import type { WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { unitLabel } from "../StockLabel/unitLabel";
import { WriteOffProduct } from "./WriteOffProduct";
import { WriteOffReasons } from "./WriteOffReasons";
import styles from "./WriteOff.module.css";

export interface WriteOffDialogProps {
  product: Product;
  onSave: (writeOff: WriteOff) => void;
  // «Deshacer»: the units go back to the stock.
  onUndo: (writeOff: WriteOff) => void;
  onClose: () => void;
}

const OTHER = "Otro";

const toastOf = (writeOff: WriteOff, unit: string, onUndo: () => void): void => {
  const amount = `${formatDecimal(writeOff.quantity)} ${unit}`;
  const undo = (): void => {
    onUndo();
    showToast({ text: `Volvieron ${amount} al stock`, icon: "undo-2" });
  };
  showToast({ text: `Se dio de baja ${amount} · ${writeOff.reason}`, isOk: true, onUndo: undo });
};

const WriteOffFoot = ({
  isOff,
  onSave,
  onClose,
}: {
  isOff: boolean;
  onSave: () => void;
  onClose: () => void;
}): JSX.Element => (
  <>
    <Button variant="plain" onClick={onClose}>
      Cancelar
    </Button>
    <span class={styles.spacer} />
    <Button variant="danger" isDisabled={isOff} onClick={onSave}>
      Dar de baja
    </Button>
  </>
);

interface OtherReasonProps {
  value: string;
  onInput: (value: string) => void;
  onEnter: () => void;
}

const OtherReason = ({ value, onInput, onEnter }: OtherReasonProps): JSX.Element => (
  <Field label="¿Por qué?" for="write-off-why">
    <Input
      id="write-off-why"
      value={value}
      maxLength={80}
      placeholder="Por ejemplo: muestra para un cliente"
      onInput={onInput}
      onEnter={onEnter}
    />
  </Field>
);

// «Dar de baja»: the product, how many and why; «Otro» asks to write it and, without it, the button
// stays off (docs/ux/lineamientos.md; docs/ux/maqueta/fb.js FB.baja). The same from Inventario.
export const WriteOffDialog = ({ product, onSave, onUndo, onClose }: WriteOffDialogProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState("Rota");
  const [other, setOther] = useState("");
  const why = reason === OTHER ? other.trim() : reason;
  const unit = unitLabel(product);
  const save = (): void => {
    const writeOff = { productId: product.id, quantity, reason: why };
    onClose();
    onSave(writeOff);
    toastOf(writeOff, unit, () => onUndo(writeOff));
  };
  const foot = <WriteOffFoot isOff={!why} onSave={save} onClose={onClose} />;
  return (
    <Overlay title="Dar de baja" icon={isPhone ? undefined : "package-minus"} foot={foot} onClose={onClose}>
      <div class={styles.stack}>
        <WriteOffProduct product={product} />
        <Field label="Cuántas">
          <Stepper
            value={formatDecimal(quantity)}
            unit={unit}
            class={styles.qty}
            hasPhoneForm={false}
            onStep={(step) => setQuantity(Math.max(1, quantity + step))}
          />
        </Field>
        <WriteOffReasons reason={reason} onPick={setReason} />
        {reason === OTHER && <OtherReason value={other} onInput={setOther} onEnter={() => why && save()} />}
      </div>
    </Overlay>
  );
};
