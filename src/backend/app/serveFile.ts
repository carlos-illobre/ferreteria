// GET /api/files/<name> (ADR-0026 §6, ADR-0043 §5): a stored file with the fixed type of its kind and cached
// for good, since its name is the hash of its content. Only names saveFile can give are looked up.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "hono";
import type { AppEnv } from "./appEnv";
import { ApiError } from "./apiError";
import { fileKinds, type FileKind } from "./fileKinds";

const namePattern = new RegExp(`^[0-9a-f]{64}\\.(${Object.keys(fileKinds).join("|")})$`);

export const serveFile = async (c: Context<AppEnv, "/files/:name">): Promise<Response> => {
  const name = c.req.param("name");
  const kind = namePattern.exec(name)?.[1] as FileKind | undefined;
  const path = join(c.var.filesDir, name);
  if (!kind || !existsSync(path)) throw new ApiError(404, "file_not_found", "The file does not exist.");
  return c.body(await readFile(path), 200, {
    "Content-Type": fileKinds[kind].contentType,
    "Cache-Control": "private, max-age=31536000, immutable",
  });
};
