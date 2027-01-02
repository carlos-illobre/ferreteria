// CU-20 «hacer una copia ahora» RF-US-29: confirming who acts first; while a copy runs the button says so.
import type { JSX } from "preact";
import { Button } from "@modules/ui-kit/client/ui/index";
import { useBackup } from "../useBackup";

export const BackupNow = (): JSX.Element => {
  const store = useBackup();
  const isRunning = store.data.value.lastCopy?.status === "running";
  return (
    <Button
      variant="primary"
      icon={isRunning ? "hourglass" : "upload"}
      data-shortcut="backups.now"
      isBusy={store.isStarting.value}
      isDisabled={isRunning}
      onClick={() => void store.copyNow()}
    >
      {isRunning ? "Haciendo la copia…" : "Hacer una copia ahora"}
    </Button>
  );
};
