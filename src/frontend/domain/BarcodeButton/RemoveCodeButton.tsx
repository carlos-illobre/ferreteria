// RF-VE-10 RF-US-22
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, ConfirmDialog } from "@modules/ui-kit/client/ui/index";
import { canDo } from "../Access/canDo";
import { barcodeGroups } from "../BarcodeText/barcodeGroups";

export interface RemoveCodeButtonProps {
  code: string;
  productName: string;
  // Where there is room: with its words.
  hasText?: boolean;
  onRemove: () => void;
}

const text = "Quitar el código";

// Next to a code of a product: takes it off, once asked. It needs «Cambiar productos».
export const RemoveCodeButton = (props: RemoveCodeButtonProps): JSX.Element | null => {
  const { code, productName, hasText = false, onRemove } = props;
  const [isAsking, setIsAsking] = useState(false);
  if (!canDo("products.edit")) return null;
  const words = hasText ? { children: text } : { isIcon: true, label: text, tip: text };
  const remove = (): void => {
    setIsAsking(false);
    onRemove();
  };
  return (
    <>
      <Button size="sm" icon="trash-2" onClick={() => setIsAsking(true)} {...words} />
      {isAsking && (
        <ConfirmDialog
          title="¿Quitar el código?"
          icon="trash-2"
          confirmLabel={text}
          onClose={() => setIsAsking(false)}
          onConfirm={remove}
        >
          El código {barcodeGroups(code).join(" ")} deja de ser de «{productName}»: al escanearlo, no lo va a
          encontrar.
        </ConfirmDialog>
      )}
    </>
  );
};
