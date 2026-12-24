// RF-IN-08, ADR-0027 §3, RF-GE-05: a write-off already on screen is sent 5 s later; «Deshacer» drops it first and
// puts the units back. The same from Ficha de producto and from Inventario.
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import type { WriteOff } from "@shared/catalog/types";
import { saveWriteOff } from "./productEditsApi";

export interface SentWriteOff {
  writeOff: WriteOff;
  // How the product's quantities are written (unitLabel).
  unit: string;
  // «Deshacer»: the units go back to the stock on screen.
  undo: () => void;
}

export const sendWriteOff = ({ writeOff, unit, undo }: SentWriteOff): void => {
  const amount = `${formatDecimal(writeOff.quantity)} ${unit}`;
  sendWithUndo({
    toast: {
      text: `Se dio de baja ${amount} · ${writeOff.reason}`,
      isOk: true,
      undoneText: `Volvieron ${amount} al stock`,
    },
    send: (key) => saveWriteOff(writeOff, key),
    undo,
    failedText: "No se pudo guardar la baja",
    savedText: "Se guardó la baja",
  });
};
