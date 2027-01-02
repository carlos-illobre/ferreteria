// RF-CF-33, ADR-0048 §20: starting, with a database to put in place if one was left ready (databaseOrder). With the new one, a start
// that fails or takes too long ends the process with an error: the service starts it again (deploy/app.container:
// Restart=on-failure) and that start goes back to the database of before. Once the server answers, it is settled.
import { databaseOrder } from "@backend/db/databaseOrder";

// Migrating and the start tasks take seconds; the copy came already up to date.
const startMs = 120_000;

interface Starting<Server> {
  dbFile: string;
  start: () => Promise<Server>;
  exit: (code: number) => void;
}

export const startRecovering = async <Server>({ dbFile, start, exit }: Starting<Server>): Promise<Server> => {
  const isTrying = databaseOrder.take(dbFile) === "trying";
  const tooLong = (): void => {
    console.error("The server did not start with the recovered copy: the next start goes back.");
    exit(1);
  };
  const timer = isTrying ? setTimeout(tooLong, startMs) : undefined;
  const server = await start();
  clearTimeout(timer);
  databaseOrder.settle(dbFile);
  return server;
};
