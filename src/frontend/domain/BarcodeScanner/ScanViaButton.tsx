// CU-06 RF-VE-01 RF-VE-10 RF-US-06 RF-IN-11
import type { JSX } from "preact";
import { Button, Icon } from "@modules/ui-kit/client/ui/index";
import { isOwnCamera } from "./isOwnCamera";
import type { ScanVia } from "./scanVia";
import styles from "./BarcodeScanner.module.css";

export interface ScanViaButtonProps {
  via: ScanVia;
  // Null: no phone is connected.
  phoneOwner: string | null;
  // What the linked phone and the way back to the computer's camera are offered with.
  phoneLabel?: string;
  computerLabel?: string;
  // The window's strong button, unless it has another one.
  phoneVariant?: "primary" | "soft";
  onSwitch: () => void;
}

const LinkedButton = ({
  phoneOwner,
  phoneLabel = "Escanear con el celular",
  phoneVariant = "primary",
  onSwitch,
}: Omit<ScanViaButtonProps, "via" | "computerLabel">): JSX.Element => (
  <Button variant={phoneVariant} tip={`Celular de ${phoneOwner} · conectado`} onClick={onSwitch}>
    <Icon name="smartphone" size="s" />
    {phoneLabel}
    <span class={styles.linked}>
      <span class={styles.dot} />
      Conectado
    </span>
  </Button>
);

// The linked phone will be the most chosen: it is the window's strong button, marked «Conectado»;
// without one, it offers to connect it; the computer's camera is the soft way back (docs/ux/lineamientos.md, «Escanear
// (computadora)»).
export const ScanViaButton = ({
  via,
  computerLabel = "Usar la cámara de la computadora",
  ...linked
}: ScanViaButtonProps): JSX.Element => {
  const { phoneOwner, onSwitch } = linked;
  if (!isOwnCamera(via))
    return (
      <Button variant="plain" icon="laptop" onClick={onSwitch}>
        {computerLabel}
      </Button>
    );
  if (phoneOwner !== null) return <LinkedButton {...linked} />;
  return (
    <Button variant="soft" icon="smartphone" tip="No hay ningún celular conectado" onClick={onSwitch}>
      Conectar el celular
    </Button>
  );
};
