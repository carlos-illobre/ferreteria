// Saving an uploaded file (ADR-0026 §6, ADR-0043 §5): the request body is the file, up to the largest limit of
// the kinds the route accepts (413); its content must be one of those kinds (415 otherwise) and its name is the
// hash of the content, so the same file is stored once and the browser can keep it for good. Returns the
// name, which the feature records.
import { createHash, randomUUID } from "node:crypto";
import { rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "hono";
import type { AppEnv } from "./appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { raiseBodyLimit } from "@modules/request-guard/server/bodyLimit";
import { fileKinds, type StoredFileKind } from "./fileKinds";

export const saveFile = async (c: Context<AppEnv>, kinds: readonly StoredFileKind[]): Promise<string> => {
  raiseBodyLimit(c, Math.max(...kinds.map((accepted) => fileKinds[accepted].maxBytes)));
  const bytes = new Uint8Array(await c.req.arrayBuffer());
  const kind = kinds.find((accepted) => fileKinds[accepted].matches(bytes));
  if (!kind) throw new ApiError(415, "file_type_not_accepted", "This kind of file is not accepted here.");
  const name = `${createHash("sha256").update(bytes).digest("hex")}.${kind}`;
  const path = join(c.var.filesDir, name);
  // Written aside and renamed, so a file is never served half written.
  const partial = `${path}.${randomUUID()}`;
  await writeFile(partial, bytes);
  await rename(partial, path);
  return name;
};
