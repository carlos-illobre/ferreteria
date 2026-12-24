// CU-22 RF-PN-08 RF-PN-09: what this screen itself is writing. The server tells every open screen of each write
// (processesChanged), this one too, and may tell it before its own answer arrives: a change heard while a write of
// its own is on its way waits for it, so only what someone else did is said. What was deleted here and still offers
// «Deshacer» stays out of the list the server sends.
import { getProcessesData } from "./api";
import type { Processes } from "./createProcesses";

// The write, and what the screen does with its answer, run as usual; meanwhile what is heard waits for them.
export const ownWrite = async <T>(store: Processes, run: () => Promise<T>): Promise<T> => {
  const write = run();
  store.writes.add(write);
  try {
    return await write;
  } finally {
    store.writes.delete(write);
  }
};

// Once every write of this screen on its way has an answer, whatever it was.
export const ownWritesDone = async (store: Processes): Promise<void> => {
  await Promise.allSettled([...store.writes]);
};

// The diagrams from the server, without those deleted here whose request has not gone yet.
export const listOf = async (store: Processes): Promise<Processes["diagrams"]["value"]> =>
  (await getProcessesData()).diagrams.filter(({ id }) => !store.removing.has(id));
