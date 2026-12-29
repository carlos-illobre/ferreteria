// The calendar of a date box, loaded the first time one is opened: it weighs nothing on what is loaded first.
import { useState } from "preact/hooks";
import type { CalendarPopover } from "./CalendarPopover";

// Beside the box, which keeps the cursor; or with the cursor inside.
export type Opened = "closed" | "beside" | "inside";
type Loaded = typeof CalendarPopover;

export interface Opening {
  opened: Opened;
  // Null until it is loaded.
  Picker: Loaded | null;
  open: (next: Opened) => void;
}

let loaded: Loaded | null = null;
const load = async (): Promise<Loaded> => (loaded ??= (await import("./CalendarPopover")).CalendarPopover);

// Without a network the first time there is no calendar, and the date is typed.
export const useOpening = (): Opening => {
  const [opened, setOpened] = useState<Opened>("closed");
  const [Picker, setPicker] = useState<Loaded | null>(() => loaded);
  const open = (next: Opened): void => {
    setOpened(next);
    if (next === "closed" || Picker) return;
    void load().then(
      (got) => setPicker(() => got),
      () => setOpened("closed"),
    );
  };
  return { opened, Picker, open };
};
