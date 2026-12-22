// The free space of the disk that holds the server's data (ADR-0048 §8, «Espacio libre mínimo en el servidor para
// armar una copia»), in percent: the snapshot and its .db.gz are written there first.
import { statfs } from "node:fs/promises";

export const freeSpacePercent = async (dir: string): Promise<number> => {
  const { bavail, blocks } = await statfs(dir);
  return (bavail / blocks) * 100;
};
