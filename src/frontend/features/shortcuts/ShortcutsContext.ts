// CU-24: the store of «Atajos de teclado» shared by its pieces (read it with useShortcuts).
import { createContext } from "preact";
import type { ShortcutsData } from "./createShortcuts";
import type { ShortcutsActions } from "./shortcutsActions";

export type ShortcutsStore = ShortcutsData & ShortcutsActions;

export const ShortcutsContext = createContext<ShortcutsStore | null>(null);
