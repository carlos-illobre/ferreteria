import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Menu } from "../Menu/Menu";
import styles from "./Select.module.css";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

export interface SelectProps<T extends string> {
  options: SelectOption<T>[];
  value: T;
  label: string;
  id?: string;
  onChange: (value: T) => void;
}

// A dropdown whose list has the mockup style instead of the browser's (docs/ux/maqueta/fb.js).
export const Select = <T extends string>({
  options,
  value,
  label,
  id,
  onChange,
}: SelectProps<T>): JSX.Element => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const items = options.map((option) => ({
    label: option.label,
    isSelected: option.value === value,
    onClick: () => onChange(option.value),
  }));
  return (
    <>
      <button
        type="button"
        id={id}
        class={`${styles.select} ${anchor ? styles.isOpen : ""}`}
        aria-label={label}
        aria-haspopup="listbox"
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        {options.find((option) => option.value === value)?.label}
      </button>
      {anchor && (
        <Menu
          anchor={anchor}
          items={items}
          title={label}
          width={Math.max(anchor.offsetWidth, 200)}
          onClose={() => setAnchor(null)}
        />
      )}
    </>
  );
};
