// CU-08 CU-11 RF-IN-08 RF-IN-12 RNF-08
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { Field, FormDialog, Stack, Stepper } from "@modules/ui-kit/client/ui/index";
import type { WriteOff } from "@shared/catalog/types";
import type { Product } from "@shared/sell/types";
import { ReasonPicker } from "../ReasonPicker/ReasonPicker";
import { writeOffReasons } from "@shared/product/writeOffReasons";
import { OTHER_REASON } from "../ReasonPicker/reasonText";
import { useWriteOff, writeOffIds } from "./useWriteOff";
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

// «Dar de baja»: the product, how many and why; «Otro» asks to write it (docs/ux/lineamientos.md). The same from
// Inventario.
export const WriteOffDialog = (props: WriteOffDialogProps): JSX.Element => {
  const { onClose } = props;
  const state = useWriteOff(props);
  return (
    <FormDialog
      {...{ title: "Dar de baja", icon: "package-minus", isIconDesktopOnly: true, onClose }}
      {...{ saveText: "Dar de baja", saveLook: { variant: "danger" } }}
      problems={state.problems}
      onSave={state.save}
    >
      <Stack>
        <div id={writeOffIds.product}>
          <WriteOffPick product={state.product} products={props.products ?? []} onPick={state.setProduct} />
        </div>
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
          otherId={writeOffIds.why}
          otherLabel="¿Por qué?"
          otherPlaceholder="Por ejemplo: muestra para un cliente"
          onPick={state.setReason}
          onOther={state.setOther}
          onEnter={state.save}
        />
      </Stack>
    </FormDialog>
  );
};
