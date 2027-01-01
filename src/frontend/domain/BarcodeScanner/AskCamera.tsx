// RF-GE-19 RF-VE-01 RF-US-06: on the computer, which camera: the phone's, which is the one most chosen, or its own. None is on until
// it is chosen.
import type { JSX } from "preact";
import { Button } from "@modules/ui-kit/client/ui/index";
import { LinkedMark } from "./LinkedMark";
import type { ScanChoice } from "./useScanVia";
import styles from "./BarcodeScanner.module.css";

export const AskCamera = ({ choice }: { choice: ScanChoice }): JSX.Element => (
  <div class={`${styles.wait} ${styles.ask}`}>
    <div class={styles.section}>¿Con qué cámara?</div>
    <Button
      variant="primary"
      size="lg"
      icon="smartphone"
      isBlock
      data-shortcut="window.main"
      data-mark-start=""
      onClick={choice.byPhone}
    >
      Usar el celular
      {choice.phoneOwner !== null && <LinkedMark />}
    </Button>
    <Button size="lg" icon="laptop" isBlock onClick={choice.byComputer}>
      Usar la cámara de la computadora
    </Button>
    {choice.phoneOwner === null && (
      <span class={styles.quiet}>No hay ningún celular conectado: te mostramos cómo conectarlo.</span>
    )}
  </div>
);
