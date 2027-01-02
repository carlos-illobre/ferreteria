// The process entry, built to dist/backend/main.js (ADR-0020): the real environment, features and clock. A stop
// (SIGTERM from the container) closes in order, so the next start does not count it as a crash (ADR-0024 §3). A database left ready by
// «Recuperar una copia» is put in place first (startRecovering), and it is this process that ends for that (serverRestart).
import { featureModules } from "./featureModules";
import { readConfig } from "./readConfig";
import { serverRestart } from "./serverRestart";
import { startRecovering } from "./startRecovering";
import { startServer } from "./startServer";
import { systemClock } from "./systemClock";

const config = readConfig(process.env);
const exit = process.exit.bind(process);

export const mainServer = await startRecovering({
  dbFile: config.dbFile,
  start: () => startServer(config, featureModules, systemClock),
  exit,
});
serverRestart.use({ close: mainServer.close, exit });
process.once("SIGTERM", () => void mainServer.close());
