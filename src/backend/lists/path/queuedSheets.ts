// ADR-0067 §7: told that a sheet waits for its recipe to be written (writerQueue listens), or a little before it is imported (importTimer).
import type { StartContext } from "@backend/app/featureModules";

type Told = (start: StartContext) => void;

export const queuedSheets: { onQueued: Told; onImporting: Told } = {
  onQueued: () => undefined,
  onImporting: () => undefined,
};
