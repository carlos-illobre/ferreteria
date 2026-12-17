// A new list where the item with that id is changed: merged with a patch, or replaced by what `change` returns
// (`() => order` puts a whole new one). The others stay the same objects.
export const replaceById = <T extends { id: string }>(
  list: readonly T[],
  id: string,
  change: Partial<T> | ((item: T) => T),
): T[] =>
  list.map((item) => {
    if (item.id !== id) return item;
    return typeof change === "function" ? change(item) : { ...item, ...change };
  });
