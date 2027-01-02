// CU-20 RF-CF-08 RF-CF-31 ADR-0048 §3 §16: where the copies go: each Google Drive connected, by its number and never by its
// account, with the last copy that got there, what the copies take, what is free and why the last one is not there; and
// connecting another, or the first one. «Desconectar» asks first; the copies in it stay.
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Button, Card, Icon, Pill } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { driveName } from "@shared/backup/driveSlots";
import { sizeText } from "@shared/backup/sizeText";
import type { BackupDriveShown } from "@shared/backup/types";
import { useBackup } from "../useBackup";
import { FoldersToMove } from "./BackupAlerts";
import { PayrollNotice } from "./PayrollNotice";
import styles from "./Parts.module.css";

const factsOf = ({ copies, bytes, freeBytes, since }: BackupDriveShown): string =>
  [
    `${countText(copies, "copia")}, ${sizeText(bytes)}`,
    freeBytes === null ? null : `${sizeText(freeBytes)} libres`,
    since && `conectado: ${since}`,
  ]
    .filter(Boolean)
    .join(" · ");

const lastText = ({ lastGood }: BackupDriveShown): string =>
  lastGood ? `Última copia: ${lastGood}` : "Todavía sin copias";

// RF-CF-32: the files go after each copy, as many as there is time for.
const FilesLeft = ({ drive }: { drive: BackupDriveShown }): JSX.Element | null =>
  drive.filesPending ? (
    <span class={drive.filesProblem ? styles.why : undefined}>
      {`Faltan subir ${countText(drive.filesPending, "archivo")}: ${drive.filesProblem ?? "siguen con la próxima copia."}`}
    </span>
  ) : null;

const Actions = ({ drive }: { drive: BackupDriveShown }): JSX.Element => {
  const store = useBackup();
  return (
    <span class={styles.driveActions}>
      {!drive.isConnected && (
        <Button size="sm" variant="soft" icon="link" onClick={() => void store.connect()}>
          Volver a conectar
        </Button>
      )}
      <Button
        size="sm"
        variant="danger"
        icon="cloud-off"
        label={`Desconectar ${driveName(drive.slot)}`}
        onClick={() => (store.asking.value = drive.slot)}
      >
        Desconectar
      </Button>
    </span>
  );
};

const looks = {
  well: { icon: "shield-check", tone: "success", text: "Anda bien", row: "" },
  bad: { icon: "cloud-off", tone: "error", text: "Con un problema", row: styles.isBad },
} as const;

const Drive = ({ drive }: { drive: BackupDriveShown }): JSX.Element => {
  const look = looks[drive.isConnected && !drive.problem ? "well" : "bad"];
  return (
    <>
      <div class={`${styles.row} ${look.row}`}>
        <Icon name={look.icon} class={styles.icon} />
        <span class={styles.text}>
          <span class={styles.driveName}>
            <b>{driveName(drive.slot)}</b>
            <Pill size="sm" tone={look.tone}>
              {look.text}
            </Pill>
          </span>
          {drive.problem && <span class={styles.why}>{drive.problem}</span>}
          <FilesLeft drive={drive} />
          <span>{lastText(drive)}</span>
          <span class={styles.detail}>{factsOf(drive)}</span>
        </span>
        {canDo("backups.drives") && <Actions drive={drive} />}
      </div>
      <FoldersToMove drive={drive} />
    </>
  );
};

// What the screen waits for: the first one.
const NotConnected = (): JSX.Element => {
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

// In the card's head: one more, for who wants the copies in more than one place.
const ConnectAnother = (): JSX.Element | null => {
  const store = useBackup();
  if (!store.data.value.hasDrivePlace || !canDo("backups.drives")) return null;
  return (
    <Button
      variant="soft"
      size="sm"
      icon="plus"
      data-shortcut="backups.connect"
      onClick={() => void store.connect()}
    >
      Conectar otro
    </Button>
  );
};

export const DriveCard = (): JSX.Element => {
  const { connection, drives } = useBackup().data.value;
  const isConnected = connection === "connected";
  return (
    <Card title="Dónde se guardan" help={isConnected && <ConnectAnother />} isPop delay={40}>
      <div class={styles.body}>
        {!isConnected && <NotConnected />}
        {drives.map((drive) => (
          <Drive key={drive.slot} drive={drive} />
        ))}
        <PayrollNotice />
      </div>
    </Card>
  );
};
