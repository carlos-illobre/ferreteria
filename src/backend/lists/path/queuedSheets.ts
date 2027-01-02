// ADR-0067 §7: told that a sheet waits for its recipe to be written; writerQueue listens.
import type { StartContext } from "@backend/app/featureModules";

export const queuedSheets: { onQueued: (start: StartContext) => void } = { onQueued: () => undefined };
