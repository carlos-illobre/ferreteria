// P-21 RF-AU-13 CU-21: «Revisar el registro» walks the chain of entries and says whether it is whole, with how many
// it checked, or from which entry it stops matching. If the check does not come back, the window says so with its own
// «Reintentar», over the list: a failed check is never taken for a good one (S4 UI-9).
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Button, CountUp, Empty, Notice, Overlay } from "@modules/ui-kit/client/ui/index";
import { checkActivity } from "../api";
import type { ActivityCheck } from "@shared/audit/types";
import styles from "./ChainCheckDialog.module.css";

const Failed = ({ onRetry }: { onRetry: () => void }): JSX.Element => (
  <Empty icon="shield-alert" iconSize="xl" title="No se pudo revisar el registro" isEntering>
    <p class={styles.sub}>No sabemos todavía si está completo. Probá de nuevo.</p>
    <Button variant="soft" icon="refresh-cw" onClick={onRetry}>
      Reintentar
    </Button>
  </Empty>
);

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
  return <Broken brokenAt={check.brokenAt} />;
};

// S4 UI-18: when the last entries are missing there is no entry, nor day, to name.
const Broken = ({ brokenAt }: { brokenAt: string | null }): JSX.Element => (
  <div class={styles.broken}>
    <Empty icon="shield-alert" iconSize="xl" badgeMotion="pop" isEntering>
      <p class={styles.lead}>
        {brokenAt === null
          ? "Alguien cambió el registro por fuera de la aplicación: faltan las últimas entradas."
          : `Alguien cambió el registro por fuera de la aplicación: ${brokenAt} no coincide.`}
      </p>
    </Empty>
    <Notice tone="info" icon="archive" isInline>
      {brokenAt === null
        ? "Para ver qué falta, compará con la última copia de seguridad."
        : "Para ver qué cambió, compará con una copia de seguridad de antes de ese día."}
    </Notice>
  </div>
);

// The check, null while it failed; asked again with «Reintentar».
const useCheck = (): { check: ActivityCheck | null | undefined; retry: () => void } => {
  const [tries, setTries] = useState(0);
  const [check, setCheck] = useState<ActivityCheck | null | undefined>(undefined);
  useEffect(() => {
    let isOpen = true;
    setCheck(undefined);
    checkActivity().then(
      (answer) => isOpen && setCheck(answer),
      () => isOpen && setCheck(null),
    );
    return () => void (isOpen = false);
  }, [tries]);
  return { check, retry: () => setTries((n) => n + 1) };
};

export const ChainCheckDialog = ({ onClose }: { onClose: () => void }): JSX.Element => {
  const { check, retry } = useCheck();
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
        {check === null ? <Failed onRetry={retry} /> : <Result check={check} />}
      </div>
    </Overlay>
  );
};
