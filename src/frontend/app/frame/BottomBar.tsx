import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Icon, Menu, type IconName, type MenuItem } from "@lib/ui/index";
import { firstScreenOf } from "../firstScreenOf";
import { menu } from "../menu";
import { sectionOf } from "../sectionOf";
import { session } from "../session";
import { useGo } from "../useGo";
import styles from "./BottomBar.module.css";

export interface BottomBarProps {
  screenId: string;
}

const main = menu.filter((section) => !section.isMore);
const more = menu.filter((section) => section.isMore);

// «Salir»: the session ends (CU-01) and Ingreso opens.
const leave = (go: (screenId: string) => void): void => {
  session.signOut();
  go("login");
};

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

// The main sections at hand; the rest, and «Salir», in «Más».
export const BottomBar = ({ screenId }: BottomBarProps): JSX.Element => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const active = sectionOf(screenId);
  const go = useGo();
  const items: (MenuItem | "separator")[] = [
    ...more.map((section) => ({
      icon: section.icon as IconName,
      label: section.name,
      hasChevron: true,
      ...(section.count === undefined ? {} : { count: section.count }),
      onClick: () => go(firstScreenOf(section)),
    })),
    "separator",
    { icon: "log-out", label: "Salir", sub: session.user.name, isDanger: true, onClick: () => leave(go) },
  ];
  return (
    <nav class={styles.bar} aria-label="Menú">
      {main.map((section) => (
        <NavItem
          key={section.id}
          icon={section.icon as IconName}
          label={section.short ?? section.name}
          isActive={section === active}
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
