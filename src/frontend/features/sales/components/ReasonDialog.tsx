// CU-10 RF-VE-08
import type { JSX } from "preact";
import { AnswerRow, FormDialog, Stack } from "@modules/ui-kit/client/ui/index";
import { ReasonPicker } from "@domain/ReasonPicker/ReasonPicker";
import type { DaySale } from "@shared/sales/types";
import type { Picked, ReasonKind } from "../createSales";
import { type MoneyAnswer, moneyAnswerId } from "../useMoneyAnswer";
import { reasonIds, useReason } from "../useReason";
import { useSales } from "../useSales";
import { saleReasons } from "../saleReasons";
import { MoneyBackNotice } from "./MoneyBackNotice";
import { ReturnItems } from "./ReturnItems";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SalesDialog.module.css";

export interface ReasonDialogProps {
  kind: ReasonKind;
  sale: DaySale;
  picked?: Picked | undefined;
}

const words = {
  void: {
    title: "Anular la venta",
    icon: "ban",
    note: "Todo lo vendido vuelve al stock",
    saveText: "Anular la venta",
  },
  return: {
    title: "Devolver productos",
    icon: "undo-2",
    note: "Lo devuelto vuelve al stock",
    saveText: "Registrar la devolución",
  },
} as const;

// RF-VE-08: a paper sale voided on a later day: its money leaves today's cash only if somebody says so.
const MoneyBackRow = ({ asked }: { asked: MoneyAnswer }): JSX.Element => (
  <div id={moneyAnswerId} tabIndex={-1}>
    <AnswerRow
      question="¿Se devolvió la plata?"
      detail="Con «Sí» sale de la caja de hoy. Con «No» la caja no cambia."
      value={asked.isMoneyBack}
      onAnswer={asked.answer}
    />
  </div>
);

// RF-VE-08: void the whole sale or return some of its products, always with a reason; the stock comes
// back and it stays in Actividad (ADR-0052 §2). «Volver» goes back to the sale.
export const ReasonDialog = ({ kind, sale, picked }: ReasonDialogProps): JSX.Element => {
  const { layer } = useSales();
  const state = useReason(kind, sale, picked);
  const { title, icon, note, saveText } = words[kind];
  return (
    <FormDialog
      {...{ title, icon, saveText }}
      // What is given back is still being worked out.
      saveLook={{ variant: "dangerStrong", isBusy: state.money.isLoading }}
      back={{ label: "Volver", onClick: () => (layer.value = { kind: "sale", saleId: sale.id }) }}
      problems={state.problems}
      onSave={state.confirm}
      onClose={() => (layer.value = null)}
    >
      <Stack>
        {kind === "return" && <ReturnItems items={sale.items} back={state.back} onStep={state.step} />}
        <ReasonPicker
          reasons={saleReasons}
          reason={state.reason}
          other={state.other}
          otherId={reasonIds.why}
          otherLabel="¿Cuál?"
          otherPlaceholder="Escribí el motivo"
          onPick={state.setReason}
          onOther={state.setOther}
        />
        {state.asked.isAsked && <MoneyBackRow asked={state.asked} />}
        <MoneyBackNotice money={state.money} />
        <p class={`${styles.note} ${text.quiet}`}>{`${note} y queda anotado en Actividad.`}</p>
      </Stack>
    </FormDialog>
  );
};
