// The secondary sections go inside «Más» (docs/ux/lineamientos.md); only what the person may open (RF-US-22).
import type { JSX } from "preact";
import isoDark from "@domain/Brand/isotipo-chico-oscuro.svg";
import iso from "@domain/Brand/isotipo-chico.svg";
import logoDark from "@domain/Brand/logo-oscuro.svg";
import logo from "@domain/Brand/logo.svg";
import { Button, Icon } from "@modules/ui-kit/client/ui/index";
import type { MenuSection } from "../menu";
import { sectionOf } from "../sectionOf";
import { shownMenu } from "../shownMenu";
import { useGo } from "../useGo";
import { MoreButton } from "./MoreButton";
import { SideItem } from "./SideItem";
import { SidebarFoot } from "./SidebarFoot";
import { useMoreOpen } from "./useMoreOpen";
import styles from "./Sidebar.module.css";

export interface SidebarProps {
  screenId: string;
  isCollapsed: boolean;
  onToggle: () => void;
}

const Brand = ({ isCollapsed, onToggle }: Omit<SidebarProps, "screenId">): JSX.Element => {
  const label = isCollapsed ? "Agrandar el menú" : "Minimizar el menú";
  return (
    <div class={styles.brand}>
      <span class={styles.mark}>
        <img class={styles.onLight} alt="" src={iso} />
        <img class={styles.onDark} alt="" src={isoDark} />
      </span>
      <span class={styles.logo}>
        <img class={styles.onLight} alt="Ferrebress" src={logo} />
        <img class={styles.onDark} alt="Ferrebress" src={logoDark} />
      </span>
      <Button variant="plain" size="sm" isIcon label={label} onClick={onToggle}>
        <Icon name={isCollapsed ? "panel-left-open" : "panel-left-close"} />
      </Button>
    </div>
  );
};

export const Sidebar = ({ screenId, isCollapsed, onToggle }: SidebarProps): JSX.Element => {
  const active = sectionOf(screenId);
  const isMoreActive = Boolean(active?.isMore);
  const [isMoreOpen, toggleMore] = useMoreOpen(isMoreActive);
  const go = useGo();
  // Expanded, the menu already shows the names: tooltips only when collapsed.
  const [collapsedClass, tips] = isCollapsed ? [styles.isCollapsed, "on"] : ["", "off"];
  const sections = shownMenu();
  const main = sections.filter((section) => !section.isMore);
  const more = sections.filter((section) => section.isMore);
  const item = (section: MenuSection): JSX.Element => (
    <SideItem key={section.id} section={section} isActive={section.id === active?.id} onGo={go} />
  );
  return (
    <nav class={`${styles.sidebar} ${collapsedClass}`} aria-label="Menú" data-tips={tips}>
      <Brand isCollapsed={isCollapsed} onToggle={onToggle} />
      <div class={styles.scroll}>
        {main.map(item)}
        <MoreButton sections={more} isOpen={isMoreOpen} hasActive={isMoreActive} onToggle={toggleMore} />
        {isMoreOpen && more.map(item)}
      </div>
      <SidebarFoot />
    </nav>
  );
};
