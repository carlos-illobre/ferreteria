// CU-10 RF-VE-09
import type { JSX } from "preact";
import { Button, Icon, Overlay, useViewport } from "@lib/ui/index";
import { useCount } from "../useCount";
import { useSales } from "../useSales";
import { CountGrid } from "./CountGrid";
import { CountNotice } from "./CountNotice";
import text from "./salesText.module.css";
import styles from "./SalesDialog.module.css";

// RF-VE-09: what is expected in each payment method against what was counted; it closes even with
// differences, which go to Anomalías (sales.html closeBox).
export const CloseDialog = (): JSX.Element => {
  const { layer } = useSales();
  const count = useCount();
  const isPhone = useViewport().isPhone.value;
  const foot = (
    <>
      <Button variant="plain" onClick={() => (layer.value = null)}>
        Volver
      </Button>
      <span class={styles.spacer} />
      <Button variant="primary" size="lg" isBusy={count.isBusy} onClick={count.confirm}>
        <Icon name="lock" />
        Cerrar la caja
      </Button>
    </>
  );
  return (
    <Overlay
      title="Cerrar la caja"
      icon={isPhone ? undefined : "lock"}
      width={760}
      foot={foot}
      onClose={() => (layer.value = null)}
    >
      <div class={styles.stack}>
        <p class={`${styles.note} ${text.quiet}`}>
          Escribí lo que contaste en cada medio. Lo esperado ya está calculado.
        </p>
        <CountGrid count={count} />
        <CountNotice differences={count.differences} />
      </div>
    </Overlay>
  );
};
