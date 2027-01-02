// CU-20 RF-CF-04 RF-US-29: what «Copias de seguridad» does. Every action asks to confirm who acts first: the request
// layer does it (a person not confirming cancels it, and the screen stays as it was).
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { driveName } from "@shared/backup/driveSlots";
import type { BackupSettingShown } from "@shared/backup/types";
import { deleteDrive, getBackupData, getDriveConnect, saveBackupSettings, saveCopyNow } from "./api";
import { textsOf, typedValue, type Backup } from "./createBackup";

export interface BackupActions {
  type: (setting: BackupSettingShown, text: string) => void;
  backToInitial: (setting: BackupSettingShown) => void;
  // Every setting, in the form only: «Guardar cambios» saves them, «Descartar» leaves them as they were.
  toRecommended: () => void;
  discard: () => void;
  save: () => Promise<void>;
  copyNow: () => Promise<void>;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
}

const SAVED = "Listo: se guardó el cambio.";

const toRecommendedOf = (store: Backup) => (): void => {
  const initials = store.data.value.settings.map(({ id, initial }) => [id, String(initial)]);
  store.typed.value = { ...store.typed.value, ...Object.fromEntries(initials) };
  store.isAskingRecommended.value = false;
};

const saveActions = (store: Backup): Pick<BackupActions, "type" | "backToInitial" | "discard" | "save"> => {
  const type = (setting: BackupSettingShown, text: string): void => {
    store.typed.value = { ...store.typed.value, [setting.id]: text };
  };
  const discard = (): void => {
    store.typed.value = textsOf(store.data.value.settings);
  };
  const send = async (): Promise<void> => {
    const changed = store.changed.value.map((one) => [one.id, typedValue(one, store.typed.value[one.id])]);
    store.data.value = await saveBackupSettings({ values: Object.fromEntries(changed) });
    discard();
    showToast({ text: SAVED, isOk: true, icon: "shield-check" });
  };
  const save = async (): Promise<void> => {
    store.isSaving.value = true;
    await saveOrRetry(send, { text: "No se pudo guardar el cambio", retriedText: SAVED, revert: discard });
    store.isSaving.value = false;
  };
  return { type, backToInitial: (setting) => type(setting, String(setting.initial)), discard, save };
};

// CU-20 «hacer una copia ahora»: the state shows it running; another one already running is said.
const copyNowOf = (store: Backup) => async (): Promise<void> => {
  store.isStarting.value = true;
  const start = async (key: string): Promise<void> => {
    const { isAlreadyRunning } = await saveCopyNow(key);
    if (isAlreadyRunning) showToast({ text: "Ya se está haciendo una copia.", icon: "hourglass" });
    store.data.value = await getBackupData();
  };
  await saveOrRetry(start, { text: "No se pudo empezar la copia", retriedText: "Haciendo la copia…" });
  store.isStarting.value = false;
};

// RF-CF-31: the one asked about.
const disconnectOf = (store: Backup) => async (): Promise<void> => {
  const slot = Number(store.asking.value);
  const done = `${driveName(slot)} desconectado.`;
  store.isDisconnecting.value = true;
  await saveOrRetry(
    async (key) => {
      store.data.value = await deleteDrive(slot, key);
      store.asking.value = null;
      showToast({ text: done, isOk: true, icon: "circle-check" });
    },
    { text: `No se pudo desconectar ${driveName(slot)}`, retriedText: done },
  );
  store.isDisconnecting.value = false;
};

export const backupActions = (store: Backup): BackupActions => ({
  ...saveActions(store),
  toRecommended: toRecommendedOf(store),
  copyNow: copyNowOf(store),
  connect: getDriveConnect,
  disconnect: disconnectOf(store),
});
