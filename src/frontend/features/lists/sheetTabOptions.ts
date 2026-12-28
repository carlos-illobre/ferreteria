// RF-VP-07 RF-VP-19: the tabs to choose from, each with how many of its rows match while something is searched. The phone's
// dropdown has no place for a count: it goes after the name.
import type { Sheet } from "./createSheet";

export interface SheetTabOption {
  value: string;
  label: string;
  count?: number;
}

export const sheetTabOptions = ({ data, search }: Sheet, isPhone: boolean): SheetTabOption[] =>
  data.tabs.map(({ name }, at) => {
    const value = String(at);
    if (!search.words.value.length) return { value, label: name };
    const count = search.counts.value[at] as number;
    return isPhone ? { value, label: `${name} (${count})` } : { value, label: name, count };
  });
