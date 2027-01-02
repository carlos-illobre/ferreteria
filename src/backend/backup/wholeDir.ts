// RF-CF-14, ADR-0048 §18: where an incremental copy is put together (wholeCopy), as big as the database: what a cut left there goes before the
// next one and when the server starts. The terminal says it is working there, so the start never takes it from under it.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

// The server and the terminal, each its own: one may be restoring while the other is.
export const wholeDirOf = (filesDir: string, by: "server" | "terminal"): string =>
  join(dirname(filesDir), by === "server" ? "backup-whole" : "backup-whole-terminal");

export const emptyWholeDir = (folder: string): Promise<void> => rm(folder, { recursive: true, force: true });

const markOf = (folder: string): string => join(folder, "working");

// When that process started: its number may be another's after the container starts again. Empty: there is none.
const startOf = async (pid: string): Promise<string> => {
  const stat = await readFile(`/proc/${pid}/stat`, "utf8").catch(() => "");
  // The 22nd field; the second one, its name, may have spaces.
  return stat.slice(stat.lastIndexOf(")") + 2).split(" ")[19] ?? "";
};

// Empty, for this process. One at a time works in each.
export const takeWholeDir = async (folder: string): Promise<void> => {
  await emptyWholeDir(folder);
  await mkdir(folder, { recursive: true });
  const pid = String(process.pid);
  await writeFile(markOf(folder), `${pid} ${await startOf(pid)}`);
};

const isWorking = async (folder: string): Promise<boolean> => {
  const mark = await readFile(markOf(folder), "utf8").catch(() => "");
  const [pid = "", started] = mark.split(" ");
  return /^\d+$/.test(pid) && started === (await startOf(pid));
};

// When the server starts nothing of its own is working.
export const emptyWholeDirsLeft = async (filesDir: string): Promise<void> => {
  await emptyWholeDir(wholeDirOf(filesDir, "server"));
  const ofTerminal = wholeDirOf(filesDir, "terminal");
  if (!(await isWorking(ofTerminal))) await emptyWholeDir(ofTerminal);
};
