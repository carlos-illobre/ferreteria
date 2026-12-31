// CU-10 RF-VE-09
import type { JSX } from "preact";
import { Button, Overlay, OverlayFoot, Stack } from "@modules/ui-kit/client/ui/index";
import { useCashCount } from "../useCashCount";
import { useSales } from "../useSales";
import { CountGrid } from "./CountGrid";
import { CountNotice } from "./CountNotice";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SalesDialog.module.css";

// RF-VE-09: what is expected in each payment method against what was counted; it closes even with
// differences, which go to Anomalías. Alt + P only takes the cursor to its button (RF-TE-25).
export const CloseDialog = (): JSX.Element => {
  const { layer } = useSales();
  const count = useCashCount();
  const foot = (
    <OverlayFoot back={{ label: "Volver", onClick: () => (layer.value = null) }}>
      <Button
        data-shortcut="window.main"
        data-danger
        data-shortcut-ask
        variant="primary"
        size="lg"
        icon="lock"
        isBusy={count.isBusy}
        onClick={count.confirm}
      >
        Cerrar la caja
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title="Cerrar la caja"
      icon="lock"
      isIconDesktopOnly
      width={760}
      foot={foot}
      onClose={() => (layer.value = null)}
    >
      <Stack>
        <p class={`${styles.note} ${text.quiet}`}>
          Escribí lo que contaste en cada medio. Lo esperado ya está calculado.
        </p>
        <CountGrid count={count} />
        <CountNotice differences={count.differences} />
      </Stack>
    </Overlay>
  );
};
