// CU-20 RF-CF-12 ADR-0048 §3 §7 §11.6: the state of the copies: the last and next copy and test, the next annual copy
// that is deleted, the last monthly or annual copy to keep by hand and the connection, with «Desconectar».
import type { JSX } from "preact";
import { Button, Icon } from "@modules/ui-kit/client/ui/index";
import { openInDrive } from "../openInDrive";
import { useBackup } from "../useBackup";
import { LastCopyStat, LastTestStat, NextCopyStat, NextTestStat } from "./CopyStats";
import styles from "./BackupState.module.css";

const AnnualDeleted = (): JSX.Element | null => {
  const annual = useBackup().data.value.nextAnnualDeleted;
  if (!annual) return null;
  return (
    <div class={styles.row}>
      <Icon name="calendar-clock" class={styles.icon} />
      <span class={styles.text}>
        <span class={styles.name}>Próxima copia anual que se borra</span>
        <b>{`La de ${annual.year}, el ${annual.when}`}</b>
      </span>
    </div>
  );
};

const ToSafekeep = (): JSX.Element | null => {
  const copy = useBackup().data.value.toSafekeep;
  if (!copy) return null;
  return (
    <div class={styles.row}>
      <Icon name="archive" class={styles.icon} />
      <span class={styles.text}>
        <span class={styles.name}>Para guardar a mano en resguardo</span>
        <b class={styles.file}>{copy.name}</b>
      </span>
      <Button size="sm" icon="external-link" onClick={() => openInDrive(copy.url)}>
        Abrir
      </Button>
    </div>
  );
};

// ADR-0048 §3: «Desconectar» asks first; the copies in Drive stay.
const Drive = (): JSX.Element | null => {
  const store = useBackup();
  if (store.data.value.connection !== "connected") return null;
  return (
    <div class={styles.row}>
      <Icon name="shield-check" class={styles.icon} />
      <span class={styles.text}>
        <span class={styles.name}>Google Drive</span>
        <b>Conectado a la cuenta de Google del responsable</b>
      </span>
      <Button size="sm" variant="danger" icon="cloud-off" onClick={() => (store.isAsking.value = true)}>
        Desconectar
      </Button>
    </div>
  );
};

export const BackupState = (): JSX.Element => (
  <>
    <div class={styles.stats}>
      <LastCopyStat />
      <NextCopyStat />
      <LastTestStat />
      <NextTestStat />
    </div>
    <AnnualDeleted />
    <ToSafekeep />
    <Drive />
  </>
);
