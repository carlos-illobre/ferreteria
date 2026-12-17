// CU-14, RF-CC-01, ADR-0026 §6: the logo a customer names, an uploaded file («<hash>.webp»), as the customer keeps it
// («<hash>»); null without one. A file never uploaded answers 400.
import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Context } from "hono";
import { ApiError } from "@backend/app/apiError";
import type { AppEnv } from "@backend/app/appEnv";

export const logoHashOf = (c: Context<AppEnv>, logo: string | null): string | null => {
  if (logo === null) return null;
  if (!existsSync(join(c.var.filesDir, logo)))
    throw new ApiError(400, "file_not_found", "Upload the logo first.");
  return logo.slice(0, -".webp".length);
};
