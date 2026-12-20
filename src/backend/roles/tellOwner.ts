// A short notice for the owner's phone (S1f, ADR-0032 §4): one line in a file of its own in OWNER_NOTICES, the
// folder the Quadlet points at inside data/; the server's notice.sh sends each file to the ntfy topic and deletes it
// (deploy/README.md, «Avisos al teléfono del dueño»). Written under another name and renamed, so it is sent whole.
// Unset (development, tests): only the log says it. A notice that cannot be written is logged and the start goes on.
import { mkdir, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { newId } from "@backend/app/newId";

export const tellOwner = async (text: string, now: Date): Promise<void> => {
  const dir = process.env["OWNER_NOTICES"];
  if (!dir) return;
  const file = join(dir, newId(now));
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(`${file}.tmp`, `${text}\n`, { flag: "wx" });
    await rename(`${file}.tmp`, `${file}.txt`);
  } catch {
    console.error("Aviso al dueño: no se pudo dejar para el teléfono; queda solo en el registro.");
  }
};
