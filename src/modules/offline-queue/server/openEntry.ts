// ADR-0060 §5: opens a sealed entry with its key; undefined when it does not open: it was not that sign-in who closed it,
// or it was changed or moved to another place.
import { createDecipheriv } from "node:crypto";
import { boundTo } from "../shared/boundTo";
import type { SealedEntry } from "../shared/types";

const tagBytes = 16;

export const openEntry = (secret: string, entry: SealedEntry): string | undefined => {
  const [key, iv, sealed] = [secret, entry.iv, entry.sealed].map((text) =>
    Buffer.from(text, "base64url"),
  ) as [Buffer, Buffer, Buffer];
  if (sealed.length < tagBytes) return undefined;
  try {
    const decipher = createDecipheriv("aes-256-gcm", key, iv, { authTagLength: tagBytes });
    decipher.setAAD(boundTo(entry));
    decipher.setAuthTag(sealed.subarray(-tagBytes));
    return Buffer.concat([decipher.update(sealed.subarray(0, -tagBytes)), decipher.final()]).toString();
  } catch {
    return undefined;
  }
};
