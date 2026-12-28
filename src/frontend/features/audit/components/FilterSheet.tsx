// P-21 RF-AU-19: the phone's filters, in a sheet: «Hecho por», «Hecho a», grupo, tipo and fechas. Each applies at
// once; the list behind already shows it.
import type { JSX } from "preact";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { useActivity } from "../useActivity";
import { DatesFilter } from "./DatesFilter";
import { FilterChips } from "./FilterChips";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ActivityFilters.module.css";

export const FilterSheet = ({ onClose }: { onClose: () => void }): JSX.Element => {
  const store = useActivity();
  const foot = (
    <OverlayFoot
      {...(store.setCount.value
        ? { back: { label: "Quitar los filtros", onClick: () => void store.clearFilters() } }
        : {})}
    >
      <Button data-shortcut="window.main" variant="primary" onClick={onClose}>
        Ver la actividad
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay title="Filtros" foot={foot} onClose={onClose}>
      <div class={styles.sheet}>
        <span class={text.quiet}>Quién lo hizo, a quién o a qué, y de qué tipo</span>
        <div class={styles.chips}>
          <FilterChips />
        </div>
        <span class={text.quiet}>Cuándo</span>
        <DatesFilter />
      </div>
    </Overlay>
  );
};
