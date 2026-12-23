// CU-20: every piece of «Copias de seguridad» reads the same store.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { BackupContext, type BackupStore } from "./BackupContext";

export const useBackup = (): BackupStore => useStore(BackupContext);
