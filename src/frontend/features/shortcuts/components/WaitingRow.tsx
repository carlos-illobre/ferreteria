// CU-24 RF-TE-26 (P-25): the action waits for its new key; Esc or «Cancelar» leave it as it was.
import type { JSX } from "preact";
import { Button } from "@modules/ui-kit/client/ui/index";
import { useShortcuts } from "../useShortcuts";
import styles from "./ActionRow.module.css";

export const WaitingRow = (): JSX.Element => (
  <>
    <span class={styles.waiting} role="status">
      Apretá la tecla nueva
    </span>
    <Button variant="plain" size="sm" onClick={useShortcuts().cancel}>
      Cancelar
    </Button>
  </>
);
