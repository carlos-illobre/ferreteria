// The secondary sections go inside «Más» (docs/ux/lineamientos.md); only what the person may open (RF-US-22).
import type { JSX } from "preact";
import { Button, Icon, MoreBelow } from "../ui/index";
import { theme } from "../theme/theme";
import type { FrameParts } from "./frameProps";
import { MoreButton } from "./MoreButton";
import { SideItem } from "./SideItem";
import type { MenuSection, Shade } from "./types";
import { useCurrentInSight } from "./useCurrentInSight";
import { useMoreOpen } from "./useMoreOpen";
import styles from "./Sidebar.module.css";

export interface SidebarProps {
  parts: FrameParts;
  screenId: string;
  isCollapsed: boolean;
  onToggle: () => void;
}

// Both pictures, one per mode: the stylesheet shows one.
const Picture = ({ shade, alt }: { shade: Shade; alt: string }): JSX.Element => (
  <>
    <img class={styles.onLight} alt={alt} src={shade.light} />
    <img class={styles.onDark} alt={alt} src={shade.dark} />
  </>
);

const Brand = ({ parts: { brand }, isCollapsed, onToggle }: Omit<SidebarProps, "screenId">): JSX.Element => {
  const label = isCollapsed ? "Agrandar el menú" : "Minimizar el menú";
  return (
    <div class={styles.brand}>
      <span class={styles.mark}>
        <Picture shade={brand.mark} alt="" />
      </span>
      <span class={styles.logo}>
        <Picture shade={brand.logo} alt={brand.name} />
      </span>
      <Button variant="plain" size="sm" isIcon label={label} onClick={onToggle}>
        <Icon name={isCollapsed ? "panel-left-open" : "panel-left-close"} />
      </Button>
    </div>
  );
};

// Expanded, the menu already shows the names: tooltips only when collapsed; with large text it opens itself over the screen.
const lookOf = (isCollapsed: boolean): [string | undefined, "on" | "off"] =>
  isCollapsed ? [styles.isCollapsed, theme.isLargeText.value ? "off" : "on"] : ["", "off"];

export const Sidebar = ({ parts, screenId, isCollapsed, onToggle }: SidebarProps): JSX.Element => {
  const active = parts.sectionOf(screenId);
  const isMoreActive = Boolean(active?.isMore);
  const [isMoreOpen, toggleMore] = useMoreOpen(isMoreActive);
  const list = useCurrentInSight(active?.id);
  const go = parts.useGo();
  const [collapsedClass, tips] = lookOf(isCollapsed);
  const sections = parts.sections();
  const main = sections.filter((section) => !section.isMore);
  const more = sections.filter((section) => section.isMore);
  const item = (section: MenuSection): JSX.Element => (
    <SideItem key={section.id} section={section} isActive={section.id === active?.id} onGo={go} />
  );
  return (
    <nav class={`${styles.sidebar} ${collapsedClass}`} aria-label="Menú" data-letters data-tips={tips}>
      <Brand parts={parts} isCollapsed={isCollapsed} onToggle={onToggle} />
      <div ref={list} class={styles.scroll}>
        {main.map(item)}
        <MoreButton sections={more} isOpen={isMoreOpen} hasActive={isMoreActive} onToggle={toggleMore} />
        {isMoreOpen && more.map(item)}
      </div>
      <MoreBelow />
      <parts.SidebarFoot isCollapsed={isCollapsed} />
    </nav>
  );
};
