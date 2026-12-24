// A section with tabs opens on its first tab.
import type { MenuSection } from "./types";

export const firstScreenOf = (section: MenuSection): string => section.tabs?.[0]?.id ?? section.id;
