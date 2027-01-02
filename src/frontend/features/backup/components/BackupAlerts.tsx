// CU-20 ADR-0048 §3 RF-CF-13: what asks for something now: what came of Google's consent, moving the new folder in
// Drive (until the first good copy), and the changes left without a copy for longer than the setting says.
import type { JSX } from "preact";
import { Button, Notice } from "@modules/ui-kit/client/ui/index";
import { backupReasons } from "@shared/backup/backupReasons";
import { driveConnectTexts } from "@shared/backup/driveConnectTexts";
import type { DriveConnectResult } from "@shared/backup/types";
import { shownDriveReturn } from "../driveReturn";
import { openInDrive } from "../openInDrive";
import { useBackup } from "../useBackup";
import styles from "./Parts.module.css";

const tones: Record<DriveConnectResult, "success" | "error" | "neutral"> = {
  connected: "success",
  otherAccount: "error",
  notConnected: "neutral",
};

export const DriveReturnNotice = (): JSX.Element | null => {
  const store = useBackup();
  const result = shownDriveReturn(store.driveReturn, store.data.value.connection);
  if (!result) return null;
  const tone = tones[result];
  return (
    <Notice tone={tone} icon={tone === "success" ? "circle-check" : "circle-alert"} class={styles.return}>
      {driveConnectTexts[result]}
    </Notice>
  );
};

export const FolderToMove = (): JSX.Element | null => {
  const folder = useBackup().data.value.folderToMove;
  if (!folder) return null;
  return (
    <Notice tone="info" icon="folder-open">
      {`Mové la carpeta ${folder.name} a copias-de-seguridad/ferrebress/ en tu Drive.`}
      <Button size="sm" icon="external-link" class={styles.open} onClick={() => openInDrive(folder.url)}>
        Abrir la carpeta
      </Button>
    </Notice>
  );
};

export const UncopiedNotice = (): JSX.Element | null => {
  const hours = useBackup().data.value.uncopiedHours;
  if (hours === null) return null;
  return (
    <Notice tone="urgent" icon="clock-alert">
      {backupReasons.uncopiedChanges.text({ hours })}
    </Notice>
  );
};
