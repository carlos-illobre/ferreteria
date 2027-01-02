// CU-10 RF-VE-13
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { Button, Field, Input, Overlay, OverlayFoot, Stack } from "@modules/ui-kit/client/ui/index";
import { textLimits } from "@shared/bounds/textLimits";
import { parseAmount } from "../parseAmount";
import { useChange } from "../useChange";
import { useSales } from "../useSales";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SalesDialog.module.css";

// What is typed, and whether it is on its way: saved once.
const useCorrection = () => {
  const { layer, correctChange } = useSales();
  const [change, setChange] = useState(formatThousands(useChange()));
  const [isBusy, setBusy] = useState(false);
  const save = async (): Promise<void> => {
    if (isBusy) return;
    setBusy(true);
    await correctChange(parseAmount(change));
    setBusy(false);
  };
  return { change, setChange, isBusy, save: () => void save(), close: () => void (layer.value = null) };
};

const SaveFoot = ({
  isBusy,
  save,
  close,
}: Omit<ReturnType<typeof useCorrection>, "change" | "setChange">) => (
  <OverlayFoot back={{ onClick: close }}>
    <Button data-shortcut="window.main" variant="primary" icon="check" isBusy={isBusy} onClick={save}>
      Guardar el cambio
    </Button>
  </OverlayFoot>
);

// RF-VE-13: a cash register that opened by itself took the change of the last opening: what was really in the drawer.
export const ChangeDialog = (): JSX.Element => {
  const { change, setChange, ...foot } = useCorrection();
  return (
    <Overlay title="Corregir el cambio" icon="pencil" foot={<SaveFoot {...foot} />} onClose={foot.close}>
      <Stack>
        <Field label="Cambio en el cajón" for="opening-change">
          <Input
            id="opening-change"
            isNumeric
            inputMode="numeric"
            maxLength={textLimits.number}
            affix="$"
            value={change}
            onInput={setChange}
            onEnter={foot.save}
          />
        </Field>
        <p class={`${styles.note} ${text.quiet}`}>
          La caja se abrió sola con el cambio de la última vez. Quién lo corrige queda en Actividad.
        </p>
      </Stack>
    </Overlay>
  );
};
