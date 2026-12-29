// CU-01 RF-US-09
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Empty, Overlay, showToast, useAfterDelay } from "@modules/ui-kit/client/ui/index";
import { entryNotices } from "../keptNotices";
import { registerFingerprint } from "../registerFingerprint";
import { signInNotice } from "../signInNotice";
import text from "@modules/ui-kit/client/theme/text.module.css";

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
  const register = async (): Promise<void> => {
    setIsSaving(true);
    const outcome = await registerFingerprint();
    setIsSaving(false);
    if (outcome === "google") signInNotice("googleAgain");
    if (outcome !== "saved") return;
    onClose();
    showToast(entryNotices.registered);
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
