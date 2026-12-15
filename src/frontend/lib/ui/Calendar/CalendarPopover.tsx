import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Overlay } from "../Overlay/Overlay";
import { Popover } from "../Popover/Popover";
import { useViewport } from "../useViewport/useViewport";
import { Calendar, type CalendarProps } from "./Calendar";

export interface CalendarPopoverProps extends CalendarProps {
  // What opened it (the calendar opens next to it on the computer).
  anchor: HTMLElement;
  onClose: () => void;
}

// The chosen day is seen marked for a moment before it closes (docs/ux/maqueta/fb.js FB.calendar).
const SEEN_MS = 140;

// The calendar next to what opened it on the computer; on the phone, in a sheet from the bottom with
// its title (docs/ux/maqueta/kit/phone-frame.js: a popover is a sheet there).
export const CalendarPopover = ({ anchor, onClose, ...props }: CalendarPopoverProps): JSX.Element => {
  const [value, setValue] = useState(props.value);
  const pick = (date: string): void => {
    setValue(date);
    setTimeout(() => {
      onClose();
      props.onPick(date);
    }, SEEN_MS);
  };
  const calendar = <Calendar {...props} value={value} onPick={pick} />;
  if (useViewport().isPhone.value) return <Overlay onClose={onClose}>{calendar}</Overlay>;
  return (
    <Popover anchor={anchor} width={304} onClose={onClose}>
      {calendar}
    </Popover>
  );
};
