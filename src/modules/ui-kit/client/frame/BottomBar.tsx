// The main sections at hand; the rest, and the host's own entries («Salir»), in «Más»; only what the person may open (RF-US-22).
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Icon, Menu, type IconName, type MenuItem } from "../ui/index";
import { firstScreenOf } from "./firstScreenOf";
import type { FrameParts } from "./frameProps";
import styles from "./BottomBar.module.css";

export interface BottomBarProps {
  parts: FrameParts;
  screenId: string;
}

const NavItem = (props: {
  icon: IconName;
  label: string;
  count?: number;
  isActive: boolean;
  onClick: (event: MouseEvent) => void;
}): JSX.Element => (
  <button
    type="button"
    class={`${styles.item} ${props.isActive ? styles.isActive : ""}`}
    onClick={props.onClick}
  >
    <span class={styles.pip}>
      <Icon name={props.icon} size="l" />
      {props.count !== undefined && <span class={styles.count}>{props.count}</span>}
    </span>
    {props.label}
  </button>
);

export const BottomBar = ({ parts, screenId }: BottomBarProps): JSX.Element => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const active = parts.sectionOf(screenId);
  const go = parts.useGo();
  const sections = parts.sections();
  const main = sections.filter((section) => !section.isMore);
  const more = sections.filter((section) => section.isMore);
  const items: (MenuItem | "separator")[] = [
    ...more.map((section) => ({
      icon: section.icon,
      label: section.name,
      hasChevron: true,
      ...(section.count === undefined ? {} : { count: section.count }),
      onClick: () => go(firstScreenOf(section)),
    })),
    "separator",
    ...parts.useMoreFoot(),
  ];
  return (
    <nav class={styles.bar} aria-label="Menú">
      {main.map((section) => (
        <NavItem
          key={section.id}
          icon={section.icon}
          label={section.short ?? section.name}
          isActive={section.id === active?.id}
          onClick={() => go(firstScreenOf(section))}
          {...(section.count === undefined ? {} : { count: section.count })}
        />
      ))}
      <NavItem
        icon="menu"
        label="Más"
        isActive={Boolean(active?.isMore)}
        onClick={(event) => setAnchor(event.currentTarget as HTMLElement)}
      />
      {anchor && <Menu anchor={anchor} title="Más" items={items} onClose={() => setAnchor(null)} />}
    </nav>
  );
};
