// What the person hears of a charge: done, undone, or not saved.
import type { SendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";

export interface FailedCharge {
  money: string;
  text: string;
  kind: string;
}

type ChargeTexts = Omit<SendWithUndo, "send" | "undo"> & { toast: { undoneText: string } };

export const chargeTexts = ({ money, text, kind }: FailedCharge): ChargeTexts => ({
  toast: {
    text: `Cobrado · ${money}`,
    isOk: true,
    undoneText: "Se anuló el cobro: la venta volvió a la pantalla",
  },
  failedText: text,
  savedText: `Se guardó el cobro de ${money}`,
  kind,
});
