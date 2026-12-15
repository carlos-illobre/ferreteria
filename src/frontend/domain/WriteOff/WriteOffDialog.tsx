// CU-08 CU-11 RF-IN-08 RF-IN-12 RNF-08
import type { JSX } from "preact";
import { formatDecimal } from "@lib/format/formatDecimal";
import { Button, Field, Input, Overlay, Stepper, useViewport } from "@lib/ui/index";
import type { WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { useWriteOff } from "./useWriteOff";
import { WriteOffPick } from "./WriteOffPick";
import { WriteOffReasons } from "./WriteOffReasons";
import styles from "./WriteOff.module.css";

export interface WriteOffDialogProps {
  // Without it (Inventario with nothing scanned) the dialog searches for it first.
  product?: Product | undefined;
  // Where to search when there is no product.
  products?: Product[];
  onSave: (writeOff: WriteOff) => void;
  // «Deshacer»: the units go back to the stock.
  onUndo: (writeOff: WriteOff) => void;
  onClose: () => void;
}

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
export const WriteOffDialog = (props: WriteOffDialogProps): JSX.Element => {
  const { onClose } = props;
  const isPhone = useViewport().isPhone.value;
  const {
    product,
    setProduct,
    quantity,
    setQuantity,
    reason,
    setReason,
    isOther,
    other,
    setOther,
    unit,
    canSave,
    save,
  } = useWriteOff(props);
  const foot = <WriteOffFoot isOff={!canSave} onSave={save} onClose={onClose} />;
  return (
    <Overlay title="Dar de baja" icon={isPhone ? undefined : "package-minus"} foot={foot} onClose={onClose}>
      <div class={styles.stack}>
        <WriteOffPick product={product} products={props.products ?? []} onPick={setProduct} />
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
        {isOther && <OtherReason value={other} onInput={setOther} onEnter={save} />}
      </div>
    </Overlay>
  );
};
