// The calendar next to what opened it on the computer; on the phone, in a sheet from the bottom with
// its title.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Overlay } from "../Overlay/Overlay";
import { Popover } from "../Popover/Popover";
import { useViewport } from "../useViewport/useViewport";
import { Calendar, type CalendarProps } from "./Calendar";

export interface CalendarPopoverProps extends CalendarProps {
  // What opened it (the calendar opens next to it on the computer).
  anchor: HTMLElement;
  // It belongs to a box: the mouse leaves the cursor there, and Tab goes on from it, out of the calendar.
  onTab?: ((event: KeyboardEvent) => void) | undefined;
  onClose: () => void;
}

// The chosen day is seen marked for a moment before it closes.
const SEEN_MS = 140;

const ofBox = (onTab: CalendarPopoverProps["onTab"]) =>
  onTab && {
    onMouseDown: (event: MouseEvent) => event.preventDefault(),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      onTab(event);
      // It is still drawn for a moment, and it is no window any more.
      (event.currentTarget as HTMLElement).inert = true;
    },
  };

export const CalendarPopover = ({ anchor, onTab, onClose, ...props }: CalendarPopoverProps): JSX.Element => {
  const [picked, setPicked] = useState<string | null>(null);
  const pick = (date: string): void => {
    setPicked(date);
    setTimeout(() => {
      onClose();
      props.onPick(date);
    }, SEEN_MS);
  };
  const calendar = <Calendar {...props} value={picked ?? props.value} onPick={pick} />;
  if (useViewport().isPhone.value) return <Overlay onClose={onClose}>{calendar}</Overlay>;
  // While the cursor is in the box this is no window: Tab and the arrows are still the page's.
  return (
    <Popover {...{ anchor, onClose, width: 304, role: props.hasFocus === false ? "group" : "dialog" }}>
      <div {...ofBox(onTab)}>{calendar}</div>
    </Popover>
  );
};
