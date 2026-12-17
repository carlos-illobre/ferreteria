// The process entry, built to dist/backend/main.js (ADR-0020): the real environment, features and clock. A stop
// (SIGTERM from the container) closes in order, so the next start does not count it as a crash (ADR-0024 §3).
import { featureModules } from "./featureModules";
import { readConfig } from "./readConfig";
import { startServer } from "./startServer";
import { systemClock } from "./systemClock";

export const mainServer = await startServer(readConfig(process.env), featureModules, systemClock);
process.once("SIGTERM", () => void mainServer.close());
