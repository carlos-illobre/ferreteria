// The process entry, built to dist/backend/main.js (ADR-0020): the real environment, features and clock.
import { featureModules } from "./featureModules";
import { readConfig } from "./readConfig";
import { startServer } from "./startServer";
import { systemClock } from "./systemClock";

export const mainServer = await startServer(readConfig(process.env), featureModules, systemClock);
