// CU-10 RF-VE-08
import type { JSX } from "preact";
import { Button, Overlay } from "@lib/ui/index";
import type { DaySale } from "@shared/sales/types";
import type { ReasonKind } from "../createSales";
import { useReason } from "../useReason";
import { useSales } from "../useSales";
import { ReasonChips } from "./ReasonChips";
import { ReturnItems } from "./ReturnItems";
import text from "./salesText.module.css";
import styles from "./SalesDialog.module.css";

export interface ReasonDialogProps {
  kind: ReasonKind;
  sale: DaySale;
}

const words = {
  void: { title: "Anular la venta", icon: "ban", note: "Todo lo vendido vuelve al stock" },
  return: { title: "Devolver productos", icon: "undo-2", note: "Lo devuelto vuelve al stock" },
} as const;

// RF-VE-08: void the whole sale or return some of its products, always with a reason; the stock comes
// back and it goes to Anomalías (sales.html reason). «Volver» goes back to the sale.
export const ReasonDialog = ({ kind, sale }: ReasonDialogProps): JSX.Element => {
  const { layer } = useSales();
  const state = useReason(kind, sale);
  const foot = (
    <>
      <Button variant="plain" onClick={() => (layer.value = { kind: "sale", saleId: sale.id })}>
        Volver
      </Button>
      <span class={styles.spacer} />
      <Button variant="dangerStrong" isDisabled={!state.isReady} onClick={state.confirm}>
        {kind === "void" ? "Anular la venta" : "Registrar la devolución"}
      </Button>
    </>
  );
  return (
    <Overlay {...words[kind]} foot={foot} onClose={() => (layer.value = null)}>
      <div class={styles.stack}>
        {kind === "return" && <ReturnItems items={sale.items} back={state.back} onStep={state.step} />}
        <ReasonChips
          reason={state.reason}
          other={state.other}
          onPick={state.setReason}
          onOther={state.setOther}
        />
        <p class={`${styles.note} ${text.quiet}`}>{`${words[kind].note} y queda anotado en Anomalías.`}</p>
      </div>
    </Overlay>
  );
};
