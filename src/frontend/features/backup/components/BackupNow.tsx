// CU-20 «hacer una copia ahora» RF-US-29: confirming who acts first; while a copy runs the button says so.
import type { JSX } from "preact";
import { Button } from "@modules/ui-kit/client/ui/index";
import { useBackup } from "../useBackup";
import styles from "./BackupCard.module.css";

export const BackupNow = (): JSX.Element => {
  const store = useBackup();
  const isRunning = store.data.value.lastCopy?.status === "running";
  return (
    <Button
      variant="soft"
      icon={isRunning ? "hourglass" : "upload"}
      class={styles.grow}
      isBusy={store.isStarting.value}
      isDisabled={isRunning}
      onClick={() => void store.copyNow()}
    >
      {isRunning ? "Haciendo la copia…" : "Hacer una copia ahora"}
    </Button>
  );
};
