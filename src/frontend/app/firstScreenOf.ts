import type { MenuSection } from "./menu";

// A section with tabs opens on its first tab.
export const firstScreenOf = (section: MenuSection): string => section.tabs?.[0]?.id ?? section.id;
