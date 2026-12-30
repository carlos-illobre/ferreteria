// ADR-0009: one section of the computer's side menu, with its badge.
import type { JSX } from "preact";
import { Icon } from "../ui/index";
import { firstScreenOf } from "./firstScreenOf";
import type { MenuSection } from "./types";
import styles from "./Sidebar.module.css";

export interface SideItemProps {
  section: MenuSection;
  isActive: boolean;
  onGo: (screenId: string) => void;
}

const itemClass = (section: MenuSection, isActive: boolean): string =>
  [styles.item, section.isMore ? styles.isMore : "", isActive ? styles.isActive : ""].join(" ");

export const SideItem = ({ section, isActive, onGo }: SideItemProps): JSX.Element => (
  <button
    type="button"
    class={itemClass(section, isActive)}
    aria-current={isActive}
    aria-label={section.name}
    data-mark
    data-row
    data-key={section.key}
    data-tip={section.name}
    data-tip-side="right"
    onClick={() => onGo(firstScreenOf(section))}
  >
    <Icon name={section.icon} />
    <span class={styles.label}>{section.name}</span>
    {section.count !== undefined && <span class={styles.count}>{section.count}</span>}
  </button>
);
