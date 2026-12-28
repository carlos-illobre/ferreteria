// ADR-0060 §3: the key of this sign-in on the device, in two halves: one in the tab, so a reload keeps it, and one in the
// browser's database, for each tab. Neither says anything alone. «Salir» deletes the second: whatever copy of the tab the browser
// keeps or restores is then of no use.
import { base64url } from "../shared/base64url";
import type { DeviceKey } from "../shared/types";
import { settled, written } from "./queueDb";
import { readTab } from "./readTab";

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
  // null: this tab has none, it was forgotten, or its halves do not match.
  read: () => Promise<KeptKey | null>;
  forget: () => Promise<void>;
}

interface TabHalf {
  id: string;
  // Names this tab's half on the disk: with another tab of the same sign-in, each has its own.
  tab: string;
  half: string;
}

interface DiskHalf {
  half: Uint8Array;
  // The SHA-256 of the whole key: two halves that are not a pair are no key.
  print: string;
}

type Bytes = Uint8Array<ArrayBuffer>;

const xor = (one: Uint8Array, other: Uint8Array): Bytes =>
  Uint8Array.from(one, (byte, at) => byte ^ (other[at] as number));

const printOf = async (bytes: Bytes): Promise<string> =>
  base64url.encode(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));

const keyOf = (bytes: Bytes): Promise<CryptoKey> =>
  crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);

const isHalf = ({ id, tab, half }: Partial<TabHalf>): boolean =>
  [id, tab, half].every((each) => typeof each === "string");

const nameOf = ({ id, tab }: Pick<TabHalf, "id" | "tab">): string => `${id}|${tab}`;

// Only this sign-in's stay: an older half opens nothing that is still needed (the server opens what waits).
const keepHalf = (db: IDBDatabase, mine: TabHalf, other: DiskHalf): Promise<void> =>
  written(db, ["halves"], async (transaction) => {
    const halves = transaction.objectStore("halves");
    for (const name of await settled(halves.getAllKeys()))
      if (!String(name).startsWith(`${mine.id}|`)) halves.delete(name);
    halves.put(other, nameOf(mine));
  });

const readKey = async (db: IDBDatabase, tab: TabValue): Promise<KeptKey | null> => {
  const mine = readTab<TabHalf>(tab, isHalf);
  if (!mine) return null;
  const halves = db.transaction("halves").objectStore("halves");
  const other = await settled<DiskHalf | undefined>(halves.get(nameOf(mine)));
  if (!other) return null;
  const whole = xor(other.half, base64url.decode(mine.half));
  return (await printOf(whole)) === other.print ? { id: mine.id, key: await keyOf(whole) } : null;
};

export const createKeyKeeper = (db: IDBDatabase, tab: TabValue): KeyKeeper => ({
  keep: async ({ id, secret }) => {
    const whole = base64url.decode(secret);
    const half = crypto.getRandomValues(new Uint8Array(32));
    const mine = { id, tab: crypto.randomUUID(), half: base64url.encode(half) };
    await keepHalf(db, mine, { half: xor(whole, half), print: await printOf(whole) });
    tab.write(JSON.stringify(mine));
  },
  read: () => readKey(db, tab),
  forget: async () => {
    tab.write(null);
    await written(db, ["halves", "copies"], async (transaction) => {
      transaction.objectStore("halves").clear();
      transaction.objectStore("copies").clear();
    });
  },
});
