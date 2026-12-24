// The free space of the disk that holds the server's data (ADR-0048 §8, «Espacio libre mínimo en el servidor para
// armar una copia»), in percent: the snapshot and its .db.gz are written there first. And in bytes, for what a restore
// in preproduction leaves on it (ADR-0057 §3 «Disco»).
import { statfs } from "node:fs/promises";

export const freeSpacePercent = async (dir: string): Promise<number> => {
  const { bavail, blocks } = await statfs(dir);
  return (bavail / blocks) * 100;
};

export const diskBytes = async (dir: string): Promise<{ freeBytes: number; totalBytes: number }> => {
  const { bavail, blocks, bsize } = await statfs(dir);
  return { freeBytes: bavail * bsize, totalBytes: blocks * bsize };
};
