// CU-20 RF-CF-08 ADR-0048 §3: where the copies go: Google Drive connected, never with the account's email, with the folder
// to move and «Desconectar», which asks first; or the way to connect it. The copies in Drive stay either way.
import type { JSX } from "preact";
import { Button, Card, Icon } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useBackup } from "../useBackup";
import { FolderToMove } from "./BackupAlerts";
import { PayrollNotice } from "./PayrollNotice";
import styles from "./Parts.module.css";

const Connected = (): JSX.Element => {
  const store = useBackup();
  return (
    <div class={styles.row}>
      <Icon name="shield-check" class={styles.icon} />
      <b class={styles.text}>Conectado</b>
      {canDo("backups.drives") && (
        <Button size="sm" variant="danger" icon="cloud-off" onClick={() => (store.isAsking.value = true)}>
          Desconectar
        </Button>
      )}
    </div>
  );
};

const Connect = (): JSX.Element => {
  const store = useBackup();
  return (
    <>
      <span class={styles.line}>
        <b class={styles.title}>Las copias no están conectadas.</b>
        <span class={styles.detail}>Conectá Google Drive para que se hagan copias.</span>
      </span>
      {canDo("backups.drives") && (
        <Button
          variant="primary"
          icon="link"
          class={styles.start}
          data-shortcut="backups.connect"
          onClick={() => void store.connect()}
        >
          Conectar Google Drive
        </Button>
      )}
    </>
  );
};

export const DriveCard = (): JSX.Element => (
  <Card title="Google Drive" isPop delay={40}>
    <div class={styles.body}>
      {useBackup().data.value.connection === "connected" ? <Connected /> : <Connect />}
      <FolderToMove />
      <PayrollNotice />
    </div>
  </Card>
);
