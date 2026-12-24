// P-21 RF-AU-13 CU-21: «Revisar el registro» walks the chain of entries and says whether it is whole, with how many
// it checked, or from which entry it stops matching.
import type { JSX } from "preact";
import { Button, CountUp, Empty, Notice, Overlay } from "@modules/ui-kit/client/ui/index";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { checkActivity } from "../api";
import type { ActivityCheck } from "@shared/audit/types";
import styles from "./ChainCheckDialog.module.css";

const Result = ({ check }: { check: ActivityCheck | undefined }): JSX.Element => {
  if (!check)
    return (
      <Empty icon="shield-check" iconSize="xl" title="Revisando el registro…" badgeMotion="pulse">
        <p class={styles.sub}>Se recorre cada entrada para ver que nadie la haya cambiado.</p>
      </Empty>
    );
  if (check.isWhole)
    return (
      <Empty icon="shield-check" iconSize="xl" badgeMotion="pop" isEntering>
        <p class={styles.lead}>
          {"El registro está completo: se revisaron "}
          <b>
            <CountUp value={check.checked} isPlain />
          </b>
          {` entradas desde el ${check.since}.`}
        </p>
      </Empty>
    );
  return (
    <div class={styles.broken}>
      <Empty icon="shield-alert" iconSize="xl" badgeMotion="pop" isEntering>
        <p class={styles.lead}>
          {`Alguien cambió el registro por fuera de la aplicación: ${check.brokenAt} no coincide.`}
        </p>
      </Empty>
      <Notice tone="info" icon="archive" isInline>
        Para ver qué cambió, compará con una copia de seguridad de antes de ese día.
      </Notice>
    </div>
  );
};

export const ChainCheckDialog = ({ onClose }: { onClose: () => void }): JSX.Element => {
  const check = useLoaded(checkActivity);
  return (
    <Overlay
      title="Revisar el registro"
      width={460}
      foot={
        <Button variant={check ? "primary" : "plain"} isBlock onClick={onClose}>
          Cerrar
        </Button>
      }
      onClose={onClose}
    >
      <div class={styles.body} aria-live="polite">
        <Result check={check} />
      </div>
    </Overlay>
  );
};
