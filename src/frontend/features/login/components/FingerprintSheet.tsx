// CU-01 RF-US-09
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Empty, Overlay, showToast, useAfterDelay } from "@lib/ui/index";
import { saveFingerprint } from "../api";
import { fingerprintMark } from "../fingerprintMark";
import text from "@lib/theme/text.module.css";

export interface FingerprintSheetProps {
  // In with the fingerprint registered (after a moment) or without it.
  onDone: (delay: number) => void;
  onClose: () => void;
}

const FirstTime = (): JSX.Element => (
  <Empty
    icon="fingerprint"
    iconSize="xl"
    title="Es la primera vez en este celular"
    badgeMotion="pulse"
    isEntering
  >
    <div class={text.quiet}>
      Con la huella registrada, la próxima vez entrás sin Google y podés entrar en la compu escaneando su
      código.
    </div>
  </Empty>
);

// CU-01: the first time on a phone, after Google, it offers to register the fingerprint.
export const FingerprintSheet = ({ onDone, onClose }: FingerprintSheetProps): JSX.Element => {
  const [isSaving, setIsSaving] = useState(false);
  const isBusy = useAfterDelay(isSaving);
  // Cancelled or refused: the sheet stays, to try again or do it later.
  const register = async (): Promise<void> => {
    setIsSaving(true);
    const isSaved = await saveFingerprint().then(
      () => true,
      () => false,
    );
    setIsSaving(false);
    if (!isSaved) return;
    fingerprintMark.set();
    onClose();
    showToast({ text: "Huella registrada", isOk: true, icon: "fingerprint" });
    onDone(700);
  };
  const later = (): void => {
    onClose();
    onDone(0);
  };
  const foot = (
    <>
      <Button variant="primary" size="lg" isBlock isBusy={isBusy} onClick={() => void register()}>
        Registrar la huella
      </Button>
      <Button variant="plain" isBlock onClick={later}>
        Hacerlo después
      </Button>
    </>
  );
  return (
    <Overlay title="Registrá tu huella" icon="fingerprint" foot={foot} isFootStacked onClose={onClose}>
      <FirstTime />
    </Overlay>
  );
};
