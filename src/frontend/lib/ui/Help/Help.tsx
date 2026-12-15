import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { Icon } from "../Icon/Icon";
import { Popover } from "../Popover/Popover";
import styles from "./Help.module.css";

export interface HelpProps {
  title: string;
  children: ComponentChildren;
  width?: number | undefined;
  label?: string;
}

// The «?» next to what it explains; its bubble says the why. Desktop only: the phone user already
// knows the app (docs/ux/lineamientos.md).
export const Help = ({ title, children, width = 300, label = "Ayuda" }: HelpProps): JSX.Element => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const close = (): void => setAnchor(null);
  return (
    <>
      <button
        type="button"
        class={`${styles.q} ${anchor ? styles.isOpen : ""}`}
        aria-label={label}
        data-help
        aria-expanded={anchor !== null}
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        ?
      </button>
      {anchor && (
        <Popover anchor={anchor} width={width} onClose={close}>
          <div class={styles.pop}>
            <div class={styles.title}>
              <Icon name="circle-help" size="s" />
              {title}
            </div>
            <div class={styles.body}>{children}</div>
          </div>
        </Popover>
      )}
    </>
  );
};
