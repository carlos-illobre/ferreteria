// CU-20: the store of «Copias de seguridad» shared by its pieces (read it with useBackup).
import { createContext } from "preact";
import type { BackupActions } from "./backupActions";
import type { Backup } from "./createBackup";

export type BackupStore = Backup & BackupActions;

export const BackupContext = createContext<BackupStore | null>(null);
