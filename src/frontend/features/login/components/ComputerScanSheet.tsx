import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Button, Empty, Overlay, showToast } from "@lib/ui/index";
import { saveComputerSignIn } from "../api";
import text from "@lib/theme/text.module.css";

export interface ComputerScanSheetProps {
  onClose: () => void;
}

// Reads the code, then waits for the fingerprint; true once the code is read.
const useComputerScan = (onClose: () => void): boolean => {
  const [isRead, setIsRead] = useState(false);
  useEffect(() => {
    let isOpen = true;
    void (async () => {
      await saveComputerSignIn("read");
      if (!isOpen) return;
      setIsRead(true);
      await saveComputerSignIn("fingerprint");
      if (!isOpen) return;
      onClose();
      showToast({ text: "Listo: la compu ya entró", isOk: true, icon: "monitor-smartphone" });
    })();
    return () => {
      isOpen = false;
    };
  }, []);
  return isRead;
};

// RF-US-02: the phone reads the computer's code; once read, the fingerprint lets the computer in.
export const ComputerScanSheet = ({ onClose }: ComputerScanSheetProps): JSX.Element => {
  const isRead = useComputerScan(onClose);
  return (
    <Overlay
      title="Apuntá al código"
      icon="qr-code"
      foot={
        <Button variant="plain" isBlock onClick={onClose}>
          Cancelar
        </Button>
      }
      onClose={onClose}
    >
      {isRead ? (
        <Empty
          key="read"
          icon="fingerprint"
          iconSize="xl"
          title="Código leído"
          badgeMotion="pulse"
          isEntering
        >
          <div class={text.quiet}>Poné la huella para que la compu entre</div>
        </Empty>
      ) : (
        <Empty key="aim" icon="scan-line" iconSize="xl" badgeMotion="pulse" isEntering>
          <div class={text.quiet}>El que aparece en la pantalla de la compu</div>
        </Empty>
      )}
    </Overlay>
  );
};
