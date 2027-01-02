// GET /api/files/<name> (ADR-0026 §6, ADR-0043 §5): a stored file with the fixed type of its kind, only to whoever
// holds the permission of a screen that shows it (RF-US-19, RF-US-24, ADR-0047 §3; fileReaders.ts) or sent the report it
// is a capture of (RF-EM-07); a file no row names is not found. A product's photo or a customer's logo is cached for good, since its name is the hash of its
// content; anything else (a document photo read by the AI, a capture of Sugerencias, a sheet) is not kept by the
// browser, so it does not stay on a shared computer after «Salir» (RNF-01). Only names saveFile can give are
// looked up.
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "hono";
import { canAny } from "@modules/access/shared/can";
import { requirePermission } from "@modules/access/server/requirePermission";
import { accessSetup } from "./access";
import type { AppEnv } from "./appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { fileKinds, storedFileKinds, type StoredFileKind } from "./fileKinds";
import { fileReaders, type FileReaders } from "./fileReaders";

const namePattern = new RegExp(`^[0-9a-f]{64}\\.(${storedFileKinds.join("|")})$`);

const notFound = (): ApiError => new ApiError(404, "file_not_found", "The file does not exist.");

// The kind of a stored file by its name; anything else is not found.
const storedKind = (c: Context<AppEnv>, name: string): StoredFileKind => {
  const kind = namePattern.exec(name)?.[1] as StoredFileKind | undefined;
  if (!kind || !existsSync(join(c.var.filesDir, name))) throw notFound();
  return kind;
};

// A file nobody owns is not found; one owned by screens the user cannot see answers 403 no_permission.
const mustRead = (c: Context<AppEnv>, { readers, isOfOwnReport }: FileReaders): void => {
  if (readers.length === 0) throw notFound();
  if (isOfOwnReport) return;
  const { permissions } = c.var;
  if (!canAny(permissions, readers))
    requirePermission(accessSetup, { userId: c.var.session.userId, permissions }, readers[0] as string);
};

export const serveFile = async (c: Context<AppEnv, "/files/:name">): Promise<Response> => {
  const name = c.req.param("name");
  const kind = storedKind(c, name);
  const asked = { hash: name.slice(0, 64), kind, userId: c.var.session.userId };
  const readers = await fileReaders(c.var.db, asked);
  mustRead(c, readers);
  return c.body(await readFile(join(c.var.filesDir, name)), 200, {
    "Content-Type": fileKinds[kind].contentType,
    "Cache-Control": readers.isCatalogImage ? "private, max-age=31536000, immutable" : "no-store",
  });
};
