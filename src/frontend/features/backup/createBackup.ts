// CU-20 RF-CF-04 RF-CF-12: the store of «Copias de seguridad»: what the server sent, what is typed in the settings and
// what is on its way (saving, a copy starting, Drive disconnecting).
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import type { BackupData, BackupSettingShown, DriveConnectResult } from "@shared/backup/types";
import type { BackupSettingId } from "@shared/backup/backupSettings";

export interface Backup {
  data: Signal<BackupData>;
  // The texts of the settings' fields; a switch is "1" or "0".
  typed: Signal<Partial<Record<BackupSettingId, string>>>;
  isSaving: Signal<boolean>;
  isStarting: Signal<boolean>;
  isDisconnecting: Signal<boolean>;
  // The settings, at the side (computer) or as a page (phone).
  isOpen: Signal<boolean>;
  // «Desconectar» asks first: the Drive it is about (its number); null: nothing asked.
  asking: Signal<number | null>;
  // ADR-0048 §3: what Google's consent ended in, once, back on the screen.
  driveReturn: DriveConnectResult | null;
  // Typed, valid and different from the value in use: what «Guardar cambios» saves.
  changed: ReadonlySignal<BackupSettingShown[]>;
  invalid: ReadonlySignal<BackupSettingShown[]>;
}

export const textsOf = (settings: BackupSettingShown[]): Partial<Record<BackupSettingId, string>> =>
  Object.fromEntries(settings.map(({ id, value }) => [id, String(value)]));

// RF-CF-04 ADR-0048 §8: a whole number within the setting's range («Entre 1 y 8»).
const WHOLE = /^\d{1,4}$/;

export const typedValue = (setting: BackupSettingShown, text: string | undefined): number | null => {
  const trimmed = (text ?? "").trim();
  if (!WHOLE.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= setting.min && value <= setting.max ? value : null;
};

const isChanged = (setting: BackupSettingShown, text: string | undefined): boolean => {
  const value = typedValue(setting, text);
  return value !== null && value !== setting.value;
};

export const createBackup = (data: BackupData, driveReturn: DriveConnectResult | null): Backup => {
  const shown = signal(data);
  const typed = signal(textsOf(data.settings));
  const settings = (): BackupSettingShown[] => shown.value.settings;
  return {
    data: shown,
    typed,
    isSaving: signal(false),
    isStarting: signal(false),
    isDisconnecting: signal(false),
    isOpen: signal(false),
    asking: signal(null),
    driveReturn,
    changed: computed(() => settings().filter((one) => isChanged(one, typed.value[one.id]))),
    invalid: computed(() => settings().filter((one) => typedValue(one, typed.value[one.id]) === null)),
  };
};
