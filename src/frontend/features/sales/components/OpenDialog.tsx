// CU-10 RF-VE-13
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatThousands } from "@lib/format/formatThousands";
import { Button, Field, Icon, Input, Overlay } from "@lib/ui/index";
import { parseAmount } from "../parseAmount";
import { openCash } from "../salesActions";
import { useSales } from "../useSales";
import text from "./salesText.module.css";
import styles from "./SalesDialog.module.css";

const OpenFoot = ({ onOpen, onClose }: { onOpen: () => void; onClose: () => void }): JSX.Element => (
  <>
    <Button variant="plain" onClick={onClose}>
      Cancelar
    </Button>
    <span class={styles.spacer} />
    <Button variant="primary" onClick={onOpen}>
      <Icon name="lock-open" size="s" />
      Abrir la caja
    </Button>
  </>
);

const numeric = { isNumeric: true, inputMode: "numeric" } as const;

// RF-VE-13: opening the cash register records the time and the change in the drawer; both come
// proposed (sales.html openBox).
export const OpenDialog = (): JSX.Element => {
  const sales = useSales();
  const sample = sales.data.openingSample;
  const [time, setTime] = useState(sample.time);
  const [change, setChange] = useState(formatThousands(sample.change));
  const close = (): void => void (sales.layer.value = null);
  const open = (): void => {
    close();
    openCash(sales, { time, by: sales.data.user, change: parseAmount(change) });
  };
  return (
    <Overlay
      title="Abrir la caja"
      icon="lock-open"
      foot={<OpenFoot onOpen={open} onClose={close} />}
      onClose={close}
    >
      <div class={styles.stack}>
        <div class={styles.g2}>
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
        </div>
        <p class={`${styles.note} ${text.quiet}`}>El cambio se suma a lo esperado en efectivo al cerrar.</p>
      </div>
    </Overlay>
  );
};
