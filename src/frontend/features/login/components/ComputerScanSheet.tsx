// CU-01
// RF-US-02: the phone reads the computer's code with its camera; once read, the fingerprint lets the computer in.
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { Button, Empty, Overlay } from "@lib/ui/index";
import { isCodeSimulated } from "../api";
import { CodeCamera } from "./CodeCamera";
import { useComputerScan } from "./useComputerScan";
import text from "@lib/theme/text.module.css";

export interface ComputerScanSheetProps {
  onClose: () => void;
}

// With sample data no camera opens: the sample code is read after a moment.
const SimulatedAim = ({ onCode }: { onCode: (code: string) => void }): JSX.Element => {
  useEffect(() => onCode("sample"), []);
  return (
    <Empty key="aim" icon="scan-line" iconSize="xl" badgeMotion="pulse" isEntering>
      <div class={text.quiet}>El que aparece en la pantalla de la compu</div>
    </Empty>
  );
};

export const ComputerScanSheet = ({ onClose }: ComputerScanSheetProps): JSX.Element => {
  const scan = useComputerScan(onClose);
  const Aim = isCodeSimulated ? SimulatedAim : CodeCamera;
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
      {scan.isRead ? (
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
        <Aim onCode={scan.read} />
      )}
    </Overlay>
  );
};
