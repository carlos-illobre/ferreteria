// P-31 CU-20 RF-GE-13 RF-CF-08 RF-CF-12 RF-CF-13 RF-CF-20 ADR-0048 §3: Copias de seguridad: what asks for something now, the
// state with «Hacer una copia ahora», Google Drive and what is kept there; beside them (under, on the phone) the notices
// and the last operations. Then the settings, with what they would take in Drive, and recovering a copy (RF-CF-33).
import type { ComponentChildren, JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useUnsaved } from "@lib/router/useUnsaved";
import { canDo } from "@domain/Access/canDo";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Card, Columns, MoreBelow, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { getBackupData, listenBackupChanged } from "./api";
import { backupActions } from "./backupActions";
import { BackupContext, type BackupStore } from "./BackupContext";
import { DriveReturnNotice, UncopiedNotice } from "./components/BackupAlerts";
import { DisconnectDialog } from "./components/DisconnectDialog";
import { DriveCard } from "./components/DriveCard";
import { KeptCard } from "./components/KeptCard";
import { NoCopiesCard } from "./components/NoCopiesCard";
import { RecoverCard } from "./components/RecoverCard";
import { RecommendedDialog } from "./components/RecommendedDialog";
import { RunList } from "./components/RunList";
import { SettingsCard } from "./components/SettingsCard";
import { StateCard } from "./components/StateCard";
import { createBackup } from "./createBackup";
import { readDriveReturn } from "./driveReturn";
import { useBackup } from "./useBackup";
import styles from "./BackupsScreen.module.css";

// The data first (left to right): back from Google, the mock backend reads ?drive= too.
const loadBackup = async (): Promise<BackupStore> => {
  const backup = createBackup(await getBackupData(), readDriveReturn());
  return { ...backup, ...backupActions(backup) };
};

const Notices = (): JSX.Element => (
  <PermissionNotices notices={useBackup().data.value.notices} place="backups" />
);

// Without Drive, connecting it comes first.
const Parts = (): JSX.Element => {
  const isConnected = useBackup().data.value.connection === "connected";
  return (
    <>
      <DriveReturnNotice />
      <UncopiedNotice />
      {!isConnected && <DriveCard />}
      <StateCard />
      {isConnected && <DriveCard />}
      <KeptCard />
      {canDo("backups.settings") && <SettingsCard />}
      {canDo("backups.restore") && <RecoverCard />}
    </>
  );
};

const Runs = (): JSX.Element => (
  <Card title="Últimas operaciones" isPop delay={120} class={styles.runs}>
    <div class={styles.list}>
      <RunList />
    </div>
  </Card>
);

const Desktop = ({ main, side }: { main: ComponentChildren; side: ComponentChildren }): JSX.Element => (
  <Columns
    side={
      <>
        <div class={`${styles.column} ${styles.side}`}>
          <Notices />
          {side}
        </div>
        <MoreBelow over="page" />
      </>
    }
    sideWidth="360px"
    gap="s5"
    class={styles.cols}
  >
    <div class={`${styles.column} ${styles.main}`}>
      <Stack gap="s4">{main}</Stack>
    </div>
    <MoreBelow over="page" />
  </Columns>
);

const Body = (): JSX.Element => {
  const { connection } = useBackup().data.value;
  const hasCopies = connection === "connected" || connection === "disconnected";
  const main = hasCopies ? <Parts /> : <NoCopiesCard />;
  const side = hasCopies && <Runs />;
  if (useViewport().isPhone.value)
    return (
      <Stack isOneColumn>
        <Notices />
        {main}
        {side}
      </Stack>
    );
  return <Desktop main={main} side={side} />;
};

export const BackupsScreen = (): JSX.Element | null => {
  const store = useLoaded(loadBackup);
  useEffect(() => store && listenBackupChanged((data) => (store.data.value = data)), [store]);
  useUnsaved(() => Boolean(store && (store.changed.value.length || store.invalid.value.length)));
  if (!store) return null;
  return (
    <BackupContext.Provider value={store}>
      <Body />
      {store.asking.value !== null && <DisconnectDialog />}
      {store.isAskingRecommended.value && <RecommendedDialog />}
    </BackupContext.Provider>
  );
};
