// The one way into the browser's storage (ESLint allows localStorage and sessionStorage only in ui-kit/client/storage): every
// key goes under this build's own prefix, the folder it is served from (ADR-0011), so the sites that share an origin
// (GitHub Pages: every site of an owner and every branch preview) never read nor clear each other's keys. Storage
// can throw (private mode, quota): without it a value lasts only for this page.

// "|" ends the folder: main's "/repo/|" is not the start of a branch's "/repo/ramas/x/|".
const PREFIX = `${import.meta.env.BASE_URL}|`;

export interface StoredValue {
  read: (key: string) => string | null;
  // null removes it.
  write: (key: string, value: string | null) => void;
  // The keys this build kept that start so.
  keysOf: (start: string) => string[];
  // Every key this build kept in this storage, and only those (RF-US-14 «Empezar de nuevo»).
  forgetAll: () => void;
}

// Through key(), which every Storage has (the browser's and memoryStorage's); a missing one reads "null", never ours.
const ownKeys = (storage: Storage): string[] =>
  Array.from({ length: storage.length }, (_, index) => String(storage.key(index))).filter((key) =>
    key.startsWith(PREFIX),
  );

export const storedValue = (area: () => Storage): StoredValue => ({
  read: (key) => {
    try {
      return area().getItem(PREFIX + key);
    } catch {
      return null;
    }
  },
  write: (key, value) => {
    try {
      if (value === null) area().removeItem(PREFIX + key);
      else area().setItem(PREFIX + key, value);
    } catch {
      // Without storage the value is not remembered.
    }
  },
  keysOf: (start) => {
    try {
      return ownKeys(area())
        .map((key) => key.slice(PREFIX.length))
        .filter((key) => key.startsWith(start));
    } catch {
      return [];
    }
  },
  forgetAll: () => {
    try {
      const storage = area();
      ownKeys(storage).forEach((key) => storage.removeItem(key));
    } catch {
      // Without storage nothing was kept.
    }
  },
});
