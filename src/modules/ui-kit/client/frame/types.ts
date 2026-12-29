// ADR-0009, ADR-0055 §2: what the host gives the frame, generic in T: what opens each entry of the menu (Ferrebress:
// its permissions).
import type { ComponentChildren, ComponentType } from "preact";
import type { IconName } from "../ui/Icon/Icon";
import type { MenuItem } from "../ui/Menu/Menu";

interface TabLook {
  id: string;
  name: string;
  count?: number | undefined;
}

// What an entry opens: what its tabs open, or, without tabs, itself: a screen, with its own T.
type Opens<T extends object, Tab> = ({ tabs: Tab[] } & { [K in keyof T]?: never }) | ({ tabs?: never } & T);

// A tab is a screen, or holds screens of its own, shown as a second row of tabs.
export type MenuLeaf<T extends object = object> = TabLook & T;
export type MenuTab<T extends object = object> = TabLook & Opens<T, MenuLeaf<T>>;

// How a section looks: its name, icon and key, its badge, and whether it goes in «Más».
interface SectionLook {
  id: string;
  name: string;
  short?: string;
  icon: IconName;
  key: string;
  count?: number | undefined;
  isMore?: boolean;
  // Its screens open by their address, with its tabs, but the menu does not show it yet.
  isUnlisted?: boolean;
}

export type MenuSection<T extends object = object> = SectionLook & Opens<T, MenuTab<T>>;

export interface FrameScreen {
  id: string;
  path: string;
  title: string;
  // A screen opened from a list (a product, an order): it goes back to it, under its tab.
  parent?: string;
  // The host shows it without the frame.
  isFrameless?: boolean;
}

// The same picture for the light and the dark mode.
export interface Shade {
  light: string;
  dark: string;
}

export interface FrameSetup<T extends object = object> {
  // Its counts may be getters: they are read while rendering.
  menu: MenuSection<T>[];
  screens: FrameScreen[];
  // Whether the person may open an entry; read while rendering, so the menu follows it.
  canOpen: (entry: T) => boolean;
  // The data-shortcut of a tab, by its place (1, 2…).
  tabShortcut?: (at: number) => string;
  // The host's router.
  useNavigate: () => (path: string) => void;
  // The name titles a page that is no screen; the mark stands for the logo in the collapsed menu.
  brand: { name: string; mark: Shade; logo: Shade };
  // What goes over the header, or over the whole phone; its height is published as --frame-bands.
  Bands: ComponentType;
  // The buttons that are always in the header, after the screen's own.
  HeaderButtons: ComponentType<{ title: string }>;
  SidebarFoot: ComponentType<{ isCollapsed: boolean }>;
  // A hook: the entries of the phone's «Más» after its separator.
  useMoreFoot: () => MenuItem[];
  // Wraps each screen: what is shown instead of one that may not open or could not load.
  ScreenBody: ComponentType<{ screenId: string; children: ComponentChildren }>;
}
