// CU-15 RF-CO-04
import type { JSX } from "preact";
import { Fill, ViewSwitch, type StoredView } from "@lib/ui/index";

// «Lista | Tablero» in the header, before the buttons always there (docs/ux/maqueta invoices.html @actions).
export const InvoicesViewSwitch = ({ view, setView }: StoredView): JSX.Element => (
  <Fill name="head-actions">
    <ViewSwitch value={view} onChange={setView} />
  </Fill>
);
