// CU-15 RF-CO-04
import type { JSX } from "preact";
import { Fill, useViewport, ViewSwitch, type StoredView } from "@lib/ui/index";

// «Lista | Tablero» in the header, before the buttons always there (docs/ux/maqueta invoices.html
// @actions). The phone frame has no place for a screen's own buttons beside its title yet: there it
// goes in the row under the title.
export const InvoicesViewSwitch = ({ view, setView }: StoredView): JSX.Element => (
  <Fill name={useViewport().isPhone.value ? "head-more" : "head-actions"}>
    <ViewSwitch value={view} onChange={setView} />
  </Fill>
);
