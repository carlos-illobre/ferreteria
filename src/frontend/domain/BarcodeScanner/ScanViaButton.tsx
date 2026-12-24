// CU-06 RF-VE-01 RF-VE-10 RF-US-06
import type { JSX } from "preact";
import { Button, Icon } from "@modules/ui-kit/client/ui/index";
import type { ScanVia } from "./scanVia";
import styles from "./BarcodeScanner.module.css";

export interface ScanViaButtonProps {
  via: ScanVia;
  phoneOwner: string;
  onSwitch: () => void;
}

// The linked phone will be the most chosen: it is the window's strong button, marked «Conectado»;
// the computer's camera is the soft way back (docs/ux/lineamientos.md, «Escanear (computadora)»).
export const ScanViaButton = ({ via, phoneOwner, onSwitch }: ScanViaButtonProps): JSX.Element =>
  via === "phone" ? (
    <Button variant="plain" onClick={onSwitch}>
      <Icon name="laptop" size="s" />
      Usar la cámara de la computadora
    </Button>
  ) : (
    <Button variant="primary" tip={`Celular de ${phoneOwner} · conectado`} onClick={onSwitch}>
      <Icon name="smartphone" size="s" />
      Escanear con el celular
      <span class={styles.linked}>
        <span class={styles.dot} />
        Conectado
      </span>
    </Button>
  );
