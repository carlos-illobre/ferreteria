// CU-20: «Copias de seguridad» against the backend (ADR-0028); mocks/api.ts has the same exports. Every action asks to
// confirm who acts first (RF-US-29): the request layer does it.
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { http } from "@lib/http/http";
import type { ServerEvents } from "@shared/events/types";
import { recoverWord } from "@shared/backup/recoverWord";
import type {
  BackupData,
  CopyNowAnswer,
  RecoverCopy,
  RecoverData,
  SaveBackupSettings,
} from "@shared/backup/types";

export const getBackupData = (): Promise<BackupData> => http.get("/api/backup/backups");

// RF-CF-04: the changed settings, in their unit; it answers the screen as it is now.
export const saveBackupSettings = (body: SaveBackupSettings): Promise<BackupData> =>
  http.post("/api/backup/settings", body);

// CU-20 «hacer una copia ahora»: it answers once the copy started, or that another one is running.
export const saveCopyNow = (key: string): Promise<CopyNowAnswer> => http.post("/api/backup/copyNow", {}, key);

// ADR-0048 §3: the browser goes to Google and comes back to Copias de seguridad (?drive=<result>).
export const getDriveConnect = async (): Promise<never> => {
  const { url } = await http.post<{ url: string }>("/api/backup/drive/connect", {});
  location.assign(url);
  return new Promise(() => undefined);
};

// ADR-0048 §3, §16: no more copies to that Drive; those in it stay. It answers the screen as it is now.
export const deleteDrive = async (slot: number, key: string): Promise<BackupData> => {
  await http.post("/api/backup/drive/disconnect", { drive: slot }, key);
  return getBackupData();
};

// RF-CF-12: a copy or a restore test ended (backupChanged); only while the screen is visible (RNF-14).
export const listenBackupChanged = (listener: (data: BackupData) => void): (() => void) => {
  // Without an answer the screen keeps what it had.
  const ask = (): void => void getBackupData().then(listener, () => undefined);
  return listenServerEvent("backupChanged", ask, { onMissed: ask });
};

// RF-CF-33: recovering a copy, each step confirmed by who acts; the server goes on by itself and tells each change (backupChanged).
export const getRecoverState = (): Promise<RecoverData> => http.get("/api/backup/recover");
export const getRecoverCopies = (): Promise<RecoverCopy[]> => http.get("/api/backup/recover/copies");
export const saveRecoverPrepare = (id: string, key: string): Promise<RecoverData> =>
  http.post("/api/backup/recover/prepare", { id }, key);
export const saveRecoverLeave = (key: string): Promise<RecoverData> =>
  http.post("/api/backup/recover/leave", {}, key);
// One of the databases of before: it frees as much disk as it takes, and there is no going back to it.
export const deleteBefore = (id: string, key: string): Promise<RecoverData> =>
  http.post("/api/backup/recover/deleteBefore", { id }, key);
export const saveRecoverConfirm = (id: string, key: string): Promise<RecoverData> =>
  http.post("/api/backup/recover/confirm", { id, word: recoverWord }, key);

// RF-CF-33: whether the server is putting a copy in place; without an answer, it is starting.
export const getIsRecovering = async (): Promise<boolean> =>
  Boolean((await http.get<{ isRecovering?: boolean }>("/api/health")).isRecovering);

// Every open screen hears it; one that missed it asks.
export const listenRecovering = (listener: (isOn: boolean) => void): (() => void) => {
  const ask = (): void => void getIsRecovering().then(listener, () => undefined);
  return listenServerEvent("recovering", ({ isOn }: ServerEvents["recovering"]) => listener(isOn), {
    onMissed: ask,
  });
};
