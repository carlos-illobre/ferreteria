// CU-20: «Copias de seguridad» against the backend. Until C16 connects it (ADR-0046), it answers with the mock
// backend in every build: named one by one, so the build's demo switch (tools/vite/demoMocks.ts) can read them.
export {
  deleteDrive,
  getBackupData,
  getDriveConnect,
  listenBackupChanged,
  saveBackupSettings,
  saveCopyNow,
} from "./mocks/api";
