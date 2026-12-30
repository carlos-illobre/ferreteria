// CU-20 RF-GE-13 RF-CF-08 RF-CF-12 RF-CF-13 ADR-0048 §3: the part «Copias de seguridad» of Administración (P-16), only with
// backups.manage: a card with the connection, the last and next copy and how many notices there are, and the whole
// part, its notices on top, at the side (computer) or as a page (phone).
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useUnsaved } from "@lib/router/useUnsaved";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { canDo } from "@domain/Access/canDo";
import { getBackupData, listenBackupChanged } from "../api";
import { backupActions } from "../backupActions";
import { BackupContext, type BackupStore } from "../BackupContext";
import { createBackup } from "../createBackup";
import { readDriveReturn } from "../driveReturn";
import { BackupCard } from "./BackupCard";
import { BackupDrawer } from "./BackupDrawer";
import { DisconnectDialog } from "./DisconnectDialog";

// The data first (left to right): back from Google, the mock backend reads ?drive= too.
const loadBackup = async (): Promise<BackupStore> => {
  const backup = createBackup(await getBackupData(), readDriveReturn());
  return { ...backup, ...backupActions(backup) };
};

const Loaded = (): JSX.Element | null => {
  const store = useLoaded(loadBackup);
  useEffect(() => store && listenBackupChanged((data) => (store.data.value = data)), [store]);
  useUnsaved(() => Boolean(store && (store.changed.value.length || store.invalid.value.length)));
  if (!store) return null;
  return (
    <BackupContext.Provider value={store}>
      <BackupCard />
      {store.isOpen.value && <BackupDrawer />}
      {store.isAsking.value && <DisconnectDialog />}
    </BackupContext.Provider>
  );
};

export const BackupPart = (): JSX.Element | null => (canDo("backups.manage") ? <Loaded /> : null);
