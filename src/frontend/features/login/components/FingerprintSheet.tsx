import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Overlay, showToast, useAfterDelay } from "@lib/ui/index";
import { saveFingerprint } from "../api";
import { SheetMessage } from "./SheetMessage";
import styles from "./LoginSheets.module.css";

export interface FingerprintSheetProps {
  // In with the fingerprint registered (after a moment) or without it.
  onDone: (delay: number) => void;
  onClose: () => void;
}

// CU-01: the first time on a phone, after Google, it offers to register the fingerprint.
export const FingerprintSheet = ({ onDone, onClose }: FingerprintSheetProps): JSX.Element => {
  const [isSaving, setIsSaving] = useState(false);
  const isBusy = useAfterDelay(isSaving);
  const register = async (): Promise<void> => {
    setIsSaving(true);
    await saveFingerprint();
    onClose();
    showToast({ text: "Huella registrada", isOk: true, icon: "fingerprint" });
    onDone(700);
  };
  const later = (): void => {
    onClose();
    onDone(0);
  };
  const foot = (
    <div class={styles.foot}>
      <Button variant="primary" size="lg" isBlock isBusy={isBusy} onClick={() => void register()}>
        Registrar la huella
      </Button>
      <Button variant="plain" isBlock onClick={later}>
        Hacerlo después
      </Button>
    </div>
  );
  return (
    <Overlay title="Registrá tu huella" icon="fingerprint" foot={foot} onClose={onClose}>
      <SheetMessage
        icon="fingerprint"
        title="Es la primera vez en este celular"
        text="Con la huella registrada, la próxima vez entrás sin Google y podés entrar en la compu escaneando su código."
      />
    </Overlay>
  );
};
