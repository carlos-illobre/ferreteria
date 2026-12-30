// Closed, it shows the sum of the counts inside (open anomalies), so they stay in sight.
import type { JSX } from "preact";
import { Icon } from "../ui/index";
import type { MenuSection } from "./types";
import styles from "./Sidebar.module.css";

export interface MoreButtonProps {
  sections: MenuSection[];
  isOpen: boolean;
  hasActive: boolean;
  onToggle: () => void;
}

export const MoreButton = ({ sections, isOpen, hasActive, onToggle }: MoreButtonProps): JSX.Element => {
  const count = isOpen ? 0 : sections.reduce((sum, section) => sum + (section.count ?? 0), 0);
  const highlight = !isOpen && hasActive ? styles.hasActive : "";
  return (
    <button
      type="button"
      class={`${styles.item} ${styles.more} ${highlight}`}
      aria-expanded={isOpen}
      aria-label="Más"
      data-mark
      data-row
      data-tip="Más"
      data-tip-side="right"
      onClick={onToggle}
    >
      <Icon name="ellipsis" />
      <span class={styles.label}>Más</span>
      {count > 0 && <span class={`${styles.count} ${styles.moreCount}`}>{count}</span>}
      <Icon name="chevron-down" size="s" class={styles.chev} />
    </button>
  );
};
