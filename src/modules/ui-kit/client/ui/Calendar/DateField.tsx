// A field that says the day («Jue 10/12/2026») and opens the calendar to change it.
import type { JSX } from "preact";
import { useRef, useState } from "preact/hooks";
import { useViewport } from "../useViewport/useViewport";
import { CalendarPopover } from "./CalendarPopover";
import { dateText } from "@modules/es-ar/shared/dateText";
import type { QuickDate } from "./CalendarQuick";
import styles from "./DateField.module.css";

export interface DateFieldProps {
  // The day shown (ISO); null while nobody chose it.
  value: string | null;
  today: string;
  min?: string | undefined;
  max?: string | undefined;
  quick?: QuickDate[] | undefined;
  // What the day is («Vence», «Día de las ventas»): read aloud, and the sheet's title on the phone.
  label: string;
  // So a Field label focuses it.
  id?: string | undefined;
  onPick: (date: string) => void;
}

// The "calendar" icon (Lucide 0.460, ISC), missing from ui-kit/client/ui Icon.
const CalendarIcon = (): JSX.Element => (
  <svg
    class={styles.icon}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="M8 2v4" />
    <path d="M16 2v4" />
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M3 10h18" />
  </svg>
);

const shownDay = (day: string | null): string => (day === null ? "" : dateText(day));
const OPEN_KEYS = new Set(["Enter", " ", "ArrowDown"]);

export const DateField = ({ label, id, ...props }: DateFieldProps): JSX.Element => {
  const ref = useRef<HTMLInputElement>(null);
  const [isOpen, setOpen] = useState(false);
  const onKeyDown = (event: KeyboardEvent): void => {
    if (!OPEN_KEYS.has(event.key)) return;
    event.preventDefault();
    setOpen(true);
  };
  // No caret and no phone keyboard: the field only opens the calendar.
  const onMouseDown = (event: MouseEvent): void => {
    event.preventDefault();
    ref.current?.focus({ preventScroll: true });
    setOpen(true);
  };
  // The sheet on the phone says what the day is; on the computer the field next to it does.
  const title = useViewport().isPhone.value ? label : undefined;
  return (
    <span class={styles.wrap}>
      <input
        ref={ref}
        {...{ id, onKeyDown, onMouseDown }}
        class={`${styles.input} ${isOpen ? styles.isOpen : ""}`}
        value={shownDay(props.value)}
        placeholder="Elegí el día"
        aria-label={label}
        aria-haspopup="dialog"
        readOnly
      />
      <CalendarIcon />
      {isOpen && ref.current && (
        <CalendarPopover {...props} anchor={ref.current} title={title} onClose={() => setOpen(false)} />
      )}
    </span>
  );
};
