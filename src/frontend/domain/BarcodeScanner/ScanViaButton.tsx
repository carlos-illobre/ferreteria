// CU-06 RF-VE-01 RF-VE-10 RF-US-06
import type { JSX } from "preact";
import { Button, Icon } from "@modules/ui-kit/client/ui/index";
import { isOwnCamera } from "./isOwnCamera";
import type { ScanVia } from "./scanVia";
import styles from "./BarcodeScanner.module.css";

export interface ScanViaButtonProps {
  via: ScanVia;
  // Null: no phone is connected.
  phoneOwner: string | null;
  onSwitch: () => void;
}

const LinkedButton = ({ phoneOwner, onSwitch }: Omit<ScanViaButtonProps, "via">): JSX.Element => (
  <Button variant="primary" tip={`Celular de ${phoneOwner} · conectado`} onClick={onSwitch}>
    <Icon name="smartphone" size="s" />
    Escanear con el celular
    <span class={styles.linked}>
      <span class={styles.dot} />
      Conectado
    </span>
  </Button>
);

// The linked phone will be the most chosen: it is the window's strong button, marked «Conectado»;
// without one, it offers to connect it; the computer's camera is the soft way back (docs/ux/lineamientos.md, «Escanear
// (computadora)»).
export const ScanViaButton = ({ via, phoneOwner, onSwitch }: ScanViaButtonProps): JSX.Element => {
  if (!isOwnCamera(via))
    return (
      <Button variant="plain" icon="laptop" onClick={onSwitch}>
        Usar la cámara de la computadora
      </Button>
    );
  if (phoneOwner !== null) return <LinkedButton phoneOwner={phoneOwner} onSwitch={onSwitch} />;
  return (
    <Button variant="soft" icon="smartphone" tip="No hay ningún celular conectado" onClick={onSwitch}>
      Conectar el celular
    </Button>
  );
};
