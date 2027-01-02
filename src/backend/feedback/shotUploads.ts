// RF-EM-07, RF-US-19: which captures each account uploaded, in memory for a day: a report only names the ones its own
// person uploaded. Files are named by their content, and whoever sent a report sees its captures: naming a file seen
// somewhere else would open it for good. After a restart the screen uploads them again («Reintentar»).
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";

const keptMs = 24 * 60 * 60 * 1000;

// By account and file, the oldest first: when it was uploaded.
const uploads = new Map<string, number>();

const keyOf = (c: Context<AppEnv>, file: string): string => `${c.var.session.userId}|${file}`;

const forgetOld = (now: number): void => {
  for (const [key, at] of uploads) {
    if (now - at < keptMs) return;
    uploads.delete(key);
  }
};

export const shotUploads = {
  note: (c: Context<AppEnv>, file: string): string => {
    const now = c.var.clock().getTime();
    forgetOld(now);
    const key = keyOf(c, file);
    uploads.delete(key);
    uploads.set(key, now);
    return file;
  },
  mustBeOwn: (c: Context<AppEnv>, files: readonly string[]): void => {
    if (files.some((file) => !uploads.has(keyOf(c, file))))
      throw new ApiError(400, "capture_not_uploaded", "Upload the capture first.");
  },
};
