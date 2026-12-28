// ADR-0060 §2: closes a value with the key of this sign-in, bound to its place. The vector is random for each one, never
// a counter: two tabs would repeat it.
import { base64url } from "../shared/base64url";
import { boundTo } from "../shared/boundTo";
import type { SealedEntry } from "../shared/types";
import type { KeptKey } from "./keyKeeper";

export const seal = async ({ id, key }: KeptKey, position: number, value: unknown): Promise<SealedEntry> => {
  const place = { keyId: id, position };
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const text = new TextEncoder().encode(JSON.stringify(value));
  const sealed = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: boundTo(place) },
    key,
    text,
  );
  return { ...place, iv: base64url.encode(iv), sealed: base64url.encode(new Uint8Array(sealed)) };
};
