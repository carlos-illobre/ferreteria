// ADR-0026 §3, §6: an uploaded image a request names («<hash>.webp», saveFile) as a row keeps it («<hash>»): a
// product's photo and thumbnail, a customer's logo; null names none. A file never uploaded answers 400.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { ApiError } from "@modules/request-guard/server/apiError";

export const uploadedHash = (filesDir: string, name: string | null): string | null => {
  if (name === null) return null;
  if (!existsSync(join(filesDir, name))) throw new ApiError(400, "file_not_found", "Upload the image first.");
  return name.slice(0, -".webp".length);
};
