// CU-22: Procesos against the backend. Until W9 connects it (ADR-0046), it answers with the mock backend in every
// build: named one by one, so the build's demo switch (tools/vite/demoMocks.ts) can read them.
export {
  createDiagram,
  deleteDiagram,
  getDiagram,
  getProcessesData,
  getVersion,
  listenDiagramChanges,
  listVersions,
  renameDiagram,
  restoreDiagram,
  saveDiagram,
} from "./mocks/api";
