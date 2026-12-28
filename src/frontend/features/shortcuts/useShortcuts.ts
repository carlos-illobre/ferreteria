// CU-24: every piece of «Atajos de teclado» reads the same store.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { ShortcutsContext, type ShortcutsStore } from "./ShortcutsContext";

export const useShortcuts = (): ShortcutsStore => useStore(ShortcutsContext);
