// The side menu, minimized or not, until the tab closes. In a narrow window (the browser's zoom) it starts minimized. RF-CF-28: with
// large text, unless the window is wide, and what the person chooses then is apart: the ordinary menu stays as it was.
import { signal, type Signal } from "@preact/signals";
import { sessionValue } from "../storage/sessionValue";
import { theme } from "../theme/theme";

const watch = (media: string): Signal<boolean> => {
  const list = window.matchMedia(media);
  const matches = signal(list.matches);
  list.addEventListener("change", () => (matches.value = list.matches));
  return matches;
};
const isWide = watch("(min-width: 1600px)");
const isNarrow = watch("(max-width: 1200px)");

const foldOf = (key: string) => ({ key, kept: signal(sessionValue.read(key)) });
const normal = foldOf("frame-collapsed");
const large = foldOf("frame-collapsed-large");

export const useMenuFold = (): [isCollapsed: boolean, toggle: () => void] => {
  const isLarge = theme.isLargeText.value;
  const { key, kept } = isLarge ? large : normal;
  const isShort = isLarge ? !isWide.value : isNarrow.value;
  const isCollapsed = kept.value === null ? isShort : kept.value === "1";
  const toggle = (): void => {
    kept.value = isCollapsed ? "0" : "1";
    sessionValue.write(key, kept.value);
  };
  return [isCollapsed, toggle];
};
