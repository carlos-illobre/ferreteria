// CU-04
import type { JSX } from "preact";
import { listsIconPaths } from "./listsIconPaths";

export interface ListsIconProps {
  name: keyof typeof listsIconPaths;
  // Pixels: 20 as lib/ui Icon «m»; inside a pill the pill sizes it.
  size?: number;
}

// An icon lib/ui/Icon does not have yet, drawn the same way.
export const ListsIcon = ({ name, size = 20 }: ListsIconProps): JSX.Element => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    style={{ flex: "none" }}
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: listsIconPaths[name] }}
  />
);
