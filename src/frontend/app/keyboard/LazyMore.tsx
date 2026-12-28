// RF-TE-19, RF-TE-37: «Otras cosas» comes in a file of its own with the first key pressed, whichever it is: Alt + «.» finds
// it already here, and whoever uses only the mouse never downloads it.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { More } from "@modules/keyboard-navigation/client/moreOf";
import type { MoreMenuProps } from "./MoreMenu";

export interface LazyMoreProps {
  more: More | null;
  onClose: () => void;
}

export const LazyMore = ({ more, onClose }: LazyMoreProps): JSX.Element | null => {
  const [Menu, setMenu] = useState<ComponentType<MoreMenuProps> | null>(null);
  useEffect(() => {
    const load = (): void => void import("./MoreMenu").then((m) => setMenu(() => m.MoreMenu));
    addEventListener("keydown", load, { once: true, capture: true });
    return () => removeEventListener("keydown", load, true);
  }, []);
  return Menu && more && <Menu more={more} onClose={onClose} />;
};
