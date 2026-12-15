// CU-04 RF-LP-07 RF-LP-08
import type { JSX } from "preact";
import { Columns } from "@lib/ui/index";
import { ImportDetail } from "./ImportDetail";
import { ImportsCard } from "./ImportsCard";

// The imports on the left; on the right, what the chosen one changed against the previous list of the
// same supplier (docs/ux/maqueta/desktop/price-history).
export const HistoryDesktop = (): JSX.Element => (
  <Columns side={<ImportsCard />} sideWidth="clamp(300px, 26vw, 360px)" gap="s5" isSideFirst>
    <ImportDetail />
  </Columns>
);
