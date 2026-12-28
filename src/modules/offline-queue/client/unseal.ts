// Opens what this same sign-in closed; undefined when it does not open (another key's, damaged or moved): the caller sets
// it aside and goes on with the others (ADR-0060 §5).
import { base64url } from "../shared/base64url";
import { boundTo } from "../shared/boundTo";
import type { SealedEntry } from "../shared/types";
import type { KeptKey } from "./keyKeeper";

export const unseal = async ({ key }: KeptKey, entry: SealedEntry): Promise<unknown> => {
  try {
    const how = { name: "AES-GCM", iv: base64url.decode(entry.iv), additionalData: boundTo(entry) };
    const text = await crypto.subtle.decrypt(how, key, base64url.decode(entry.sealed));
    return JSON.parse(new TextDecoder().decode(text)) as unknown;
  } catch {
    return undefined;
  }
};
