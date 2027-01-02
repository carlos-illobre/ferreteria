// RF-CF-33, ADR-0048 §20: the server ends so the service starts it again (deploy/app.container: Restart=on-failure), to put a database
// in place. Ending in order waits for the open event channels: it is given a few seconds, and it ends anyway, since a
// database left open opens whole from its -wal.
export const restartCode = 75;

const orderlyMs = 5_000;

interface Ending {
  close: () => Promise<void>;
  exit: (code: number) => void;
}

let ending: Ending | null = null;

// The process entry says how it ends.
const use = (how: Ending | null): void => {
  ending = how;
};

const now = async (): Promise<void> => {
  if (!ending) throw new Error("Nobody restarts this server.");
  const { close, exit } = ending;
  const inOrder = close().catch((error: unknown) =>
    console.error("The server did not close in order:", error),
  );
  await Promise.race([inOrder, new Promise((done) => setTimeout(done, orderlyMs))]);
  exit(restartCode);
};

export const serverRestart = { use, now };
