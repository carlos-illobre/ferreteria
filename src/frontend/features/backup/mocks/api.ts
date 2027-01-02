// The mock backend of «Copias de seguridad» (ADR-0046, CU-20): what api.ts exports, answered in memory. The state
// comes from /backups?backup=<scenario> (backupMockData) and, back from Google, from ?drive=<result>.
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import type { BackupData, BackupRunShown, CopyNowAnswer, SaveBackupSettings } from "@shared/backup/types";
import { backupMockData, type BackupScenario } from "./backupMockData";

const param = (name: string): string | null => new URLSearchParams(globalThis.location?.search).get(name);

// Back from Google with the account connected, the copies start from nothing; otherwise, the scenario asked.
const scenario = (): BackupScenario => {
  const asked = param("backup") as BackupScenario | null;
  if (asked && asked in backupMockData) return asked;
  if (param("drive") === "connected") return "new";
  return param("drive") ? "disconnected" : "default";
};

const state = keptMock(() => backupMockData[scenario()]());

const listeners = new Set<(data: BackupData) => void>();

const change = (data: BackupData): BackupData => {
  state.set(data);
  listeners.forEach((listener) => listener(data));
  return data;
};

export const getBackupData = async (): Promise<BackupData> => state.get();

// RF-CF-04: the changed settings, in their unit; it answers the screen as it is now.
export const saveBackupSettings = async ({ values }: SaveBackupSettings): Promise<BackupData> => {
  await mockDelay(600);
  const data = state.get();
  return change({
    ...data,
    settings: data.settings.map((one) => ({ ...one, value: values[one.id] ?? one.value })),
  });
};

const runningCopy = (copyKind: "frecuente" | "manual", when: string): BackupRunShown => ({
  id: `run-${copyKind}`,
  operation: "copy",
  copyKind,
  status: "running",
  when,
  sizeBytes: null,
  text: null,
});

// The copy ends a moment later; the screen hears it as it would hear the server's event.
const finishCopy = async (copy: BackupRunShown): Promise<void> => {
  await mockDelay(4000);
  const data = state.get();
  const done = { ...copy, status: "done" as const, sizeBytes: 12_900_000 };
  change({ ...data, lastCopy: done, runs: [done, ...data.runs] });
};

// CU-20 «hacer una copia ahora»: it answers at once; with another copy running (?backup=busy), it says so.
export const saveCopyNow: (key: string) => Promise<CopyNowAnswer> = async () => {
  await mockDelay(500);
  const isAlreadyRunning = scenario() === "busy";
  const copy = isAlreadyRunning
    ? runningCopy("frecuente", "Hoy, 09:58")
    : runningCopy("manual", "Hoy, 10:00");
  change({ ...state.get(), lastCopy: copy });
  void finishCopy(copy);
  return { isAlreadyRunning };
};

// ADR-0048 §3: the browser goes to Google and comes back to Copias de seguridad (?drive=<result>).
export const getDriveConnect = async (): Promise<never> => {
  await mockDelay(700);
  location.assign("/backups?drive=connected");
  return new Promise(() => undefined);
};

// ADR-0048 §3, §16: no more copies to that Drive; those in it stay.
export const deleteDrive: (slot: number, key: string) => Promise<BackupData> = async (slot) => {
  await mockDelay(700);
  const data = state.get();
  const drives = data.drives.filter((drive) => drive.slot !== slot);
  return change(drives.length > 0 ? { ...data, drives, hasDrivePlace: true } : backupMockData.disconnected());
};

// The server's event when an operation ends (C16: backupChanged): the screen shows it without asking.
export const listenBackupChanged = (listener: (data: BackupData) => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
