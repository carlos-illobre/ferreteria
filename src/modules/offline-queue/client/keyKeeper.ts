// ADR-0060 §3: the key of this sign-in on the device, in two halves: one in the tab, so a reload keeps it, and one in the
// browser's database. Neither says anything alone. «Salir» deletes the second: whatever copy of the tab the browser
// keeps or restores is then of no use.
import { base64url } from "../shared/base64url";
import type { DeviceKey } from "../shared/types";
import { settled, written } from "./queueDb";

// The tab's own storage, as the host names it.
export interface TabValue {
  read: () => string | null;
  write: (value: string | null) => void;
}

export interface KeptKey {
  id: string;
  key: CryptoKey;
}

export interface KeyKeeper {
  keep: (given: DeviceKey) => Promise<void>;
  // null: this tab has none, or it was forgotten.
  read: () => Promise<KeptKey | null>;
  forget: () => Promise<void>;
}

const xor = (one: Uint8Array, other: Uint8Array): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(one, (byte, at) => byte ^ (other[at] as number));

const keyOf = (bytes: Uint8Array<ArrayBuffer>): Promise<CryptoKey> =>
  crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);

export const createKeyKeeper = (db: IDBDatabase, tab: TabValue): KeyKeeper => ({
  keep: async ({ id, secret }) => {
    const mine = crypto.getRandomValues(new Uint8Array(32));
    // Only this sign-in's: an older half opens nothing that is still needed (the server opens what waits).
    await written(db, ["halves"], async (transaction) => {
      const halves = transaction.objectStore("halves");
      halves.clear();
      halves.put(xor(base64url.decode(secret), mine), id);
    });
    tab.write(JSON.stringify({ id, half: base64url.encode(mine) }));
  },
  read: async () => {
    const kept = tab.read();
    if (kept === null) return null;
    const { id, half } = JSON.parse(kept) as { id: string; half: string };
    const other = await settled<Uint8Array | undefined>(
      db.transaction("halves").objectStore("halves").get(id),
    );
    return other ? { id, key: await keyOf(xor(base64url.decode(half), other)) } : null;
  },
  forget: async () => {
    tab.write(null);
    await written(db, ["halves", "copies"], async (transaction) => {
      transaction.objectStore("halves").clear();
      transaction.objectStore("copies").clear();
    });
  },
});
