// The side menu, minimized or not, until the tab closes. RF-CF-28: with large text it starts minimized unless the window is wide, and
// what the person chooses then is apart: the ordinary menu stays as it was.
import { signal } from "@preact/signals";
import { sessionValue } from "../storage/sessionValue";
import { theme } from "../theme/theme";

const wide = window.matchMedia("(min-width: 1600px)");
const isWide = signal(wide.matches);
wide.addEventListener("change", () => (isWide.value = wide.matches));

const foldOf = (key: string) => ({ key, kept: signal(sessionValue.read(key)) });
const normal = foldOf("frame-collapsed");
const large = foldOf("frame-collapsed-large");

export const useMenuFold = (): [isCollapsed: boolean, toggle: () => void] => {
  const isLarge = theme.isLargeText.value;
  const { key, kept } = isLarge ? large : normal;
  const isCollapsed = kept.value === null ? isLarge && !isWide.value : kept.value === "1";
  const toggle = (): void => {
    kept.value = isCollapsed ? "0" : "1";
    sessionValue.write(key, kept.value);
  };
  return [isCollapsed, toggle];
};
