// CU-08 CU-11 RF-IN-08 RF-IN-12 RNF-08
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { Button, Field, Overlay, OverlayFoot, Stack, Stepper } from "@modules/ui-kit/client/ui/index";
import type { WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { ReasonPicker } from "../ReasonPicker/ReasonPicker";
import { writeOffReasons } from "@shared/product/writeOffReasons";
import { OTHER_REASON } from "../ReasonPicker/reasonText";
import { useWriteOff } from "./useWriteOff";
import { WriteOffPick } from "./WriteOffPick";
import styles from "./WriteOff.module.css";

export interface WriteOffDialogProps {
  // Without it (Inventario with nothing scanned) the dialog searches for it first.
  product?: Product | undefined;
  // Where to search when there is no product.
  products?: Product[];
  // The screen takes the units out and sends it with «Deshacer» (domain/ProductEdits/sendWriteOff).
  onSave: (writeOff: WriteOff) => void;
  onClose: () => void;
}

// RF-IN-08: always with a reason; «Otro» (RF-IN-12) is written.
const REASONS = [...Object.keys(writeOffReasons), OTHER_REASON];

const SaveButton = ({ canSave, save }: ReturnType<typeof useWriteOff>): JSX.Element => (
  <Button data-shortcut="window.main" data-danger variant="danger" isDisabled={!canSave} onClick={save}>
    Dar de baja
  </Button>
);

// «Dar de baja»: the product, how many and why; «Otro» asks to write it and, without it, the button
// stays off (docs/ux/lineamientos.md). The same from Inventario.
export const WriteOffDialog = (props: WriteOffDialogProps): JSX.Element => {
  const { onClose } = props;
  const state = useWriteOff(props);
  const foot = (
    <OverlayFoot back={{ onClick: onClose }}>
      <SaveButton {...state} />
    </OverlayFoot>
  );
  return (
    <Overlay title="Dar de baja" icon="package-minus" isIconDesktopOnly foot={foot} onClose={onClose}>
      <Stack>
        <WriteOffPick product={state.product} products={props.products ?? []} onPick={state.setProduct} />
        <Field label="Cuántas">
          <Stepper
            value={formatDecimal(state.quantity)}
            unit={state.unit}
            class={styles.qty}
            hasPhoneForm={false}
            onStep={(step) => state.setQuantity(Math.max(1, state.quantity + step))}
          />
        </Field>
        <ReasonPicker
          reasons={REASONS}
          reason={state.reason}
          other={state.other}
          otherId="write-off-why"
          otherLabel="¿Por qué?"
          otherPlaceholder="Por ejemplo: muestra para un cliente"
          onPick={state.setReason}
          onOther={state.setOther}
          onEnter={state.save}
        />
      </Stack>
    </Overlay>
  );
};
