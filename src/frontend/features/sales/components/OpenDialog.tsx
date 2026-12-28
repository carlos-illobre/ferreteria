// CU-10 RF-VE-13
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { Button, Field, FieldRow, Input, Overlay, OverlayFoot, Stack } from "@modules/ui-kit/client/ui/index";
import { parseAmount } from "../parseAmount";
import { useSales } from "../useSales";
import { textLimits } from "@shared/bounds/textLimits";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SalesDialog.module.css";

const OpenFoot = ({ onOpen, onClose }: { onOpen: () => void; onClose: () => void }): JSX.Element => (
  <OverlayFoot back={{ onClick: onClose }}>
    <Button data-shortcut="window.main" variant="primary" icon="lock-open" onClick={onOpen}>
      Abrir la caja
    </Button>
  </OverlayFoot>
);

const numeric = { isNumeric: true, inputMode: "numeric", maxLength: textLimits.number } as const;

// RF-VE-13: opening the cash register records the time and the change in the drawer; both come
// proposed.
export const OpenDialog = (): JSX.Element => {
  const sales = useSales();
  const sample = sales.data.openingSample;
  const [time, setTime] = useState(sample.time);
  const [change, setChange] = useState(formatThousands(sample.change));
  const close = (): void => void (sales.layer.value = null);
  const open = (): void => {
    close();
    sales.openCash({ time, change: parseAmount(change) });
  };
  return (
    <Overlay
      title="Abrir la caja"
      icon="lock-open"
      foot={<OpenFoot onOpen={open} onClose={close} />}
      onClose={close}
    >
      <Stack>
        <FieldRow>
          <Field label="Hora" for="open-time">
            <Input id="open-time" {...numeric} value={time} onInput={setTime} onEnter={open} />
          </Field>
          <Field label="Cambio en el cajón" for="open-change">
            <Input
              id="open-change"
              {...numeric}
              value={change}
              affix="$"
              onInput={setChange}
              onEnter={open}
            />
          </Field>
        </FieldRow>
        <p class={`${styles.note} ${text.quiet}`}>El cambio se suma a lo esperado en efectivo al cerrar.</p>
      </Stack>
    </Overlay>
  );
};
