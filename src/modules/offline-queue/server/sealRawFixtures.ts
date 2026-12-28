// Closes any text as a device would, for what the module's client never sends.
import { createCipheriv, randomBytes } from "node:crypto";
import { boundTo } from "../shared/boundTo";
import type { SealedEntry } from "../shared/types";

export const sealRaw = (
  secret: string,
  place: Pick<SealedEntry, "keyId" | "position">,
  text: string,
): SealedEntry => {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(secret, "base64url"), iv);
  cipher.setAAD(boundTo(place));
  const sealed = Buffer.concat([cipher.update(text), cipher.final(), cipher.getAuthTag()]);
  return { ...place, iv: iv.toString("base64url"), sealed: sealed.toString("base64url") };
};
