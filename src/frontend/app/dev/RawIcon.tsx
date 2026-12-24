// Dev gallery: an icon at an exact pixel size.
import type { JSX } from "preact";
import { iconPaths } from "@modules/ui-kit/client/ui/Icon/iconPaths";

// Icon at an exact pixel size (the gallery needs 14 px, which ui-kit/client/ui/Icon has no size for).

export interface RawIconProps {
  name: keyof typeof iconPaths;
  size: number;
}

export const RawIcon = ({ name, size }: RawIconProps): JSX.Element => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: iconPaths[name] }}
  />
);
