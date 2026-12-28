// What a tab's own storage says, if it is what this wrote: anything else (damaged, or written by hand) counts as nothing.
import type { TabValue } from "./keyKeeper";

export const readTab = <T>(tab: TabValue, isMine: (value: Partial<T>) => boolean): T | null => {
  try {
    const value = JSON.parse(tab.read() ?? "null") as Partial<T> | null;
    return value && isMine(value) ? (value as T) : null;
  } catch {
    return null;
  }
};
