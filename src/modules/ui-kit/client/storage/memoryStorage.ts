// A Storage kept in memory, starting as a copy of another: what is written there lasts only for this page and never
// reaches the device's storage.
export const memoryStorage = (from: Storage): Storage => {
  const items = new Map<string, string>();
  for (let index = 0; index < from.length; index++) {
    const key = from.key(index);
    if (key !== null) items.set(key, from.getItem(key) ?? "");
  }
  return {
    get length() {
      return items.size;
    },
    key: (index) => [...items.keys()][index] ?? null,
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, String(value)),
    removeItem: (key) => void items.delete(key),
    clear: () => items.clear(),
  };
};
