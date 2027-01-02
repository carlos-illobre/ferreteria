// P-21 CU-21 RF-AU-19: the computer: the filters above the list on the left; the entry open, always in sight, on
// the right.
import type { JSX } from "preact";
import { Button, Columns, Help } from "@modules/ui-kit/client/ui/index";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { useActivity } from "../useActivity";
import { ActivityList } from "./ActivityList";
import { ActivitySide } from "./ActivitySide";
import { DatesFilter } from "./DatesFilter";
import { FilterChips } from "./FilterChips";
import { OutcomeFilter } from "./OutcomeFilter";
import filters from "./ActivityFilters.module.css";
import styles from "./AuditDesktop.module.css";

const WhatHelp = (): JSX.Element => (
  <Help title="Qué es la actividad" width={360}>
    <p>
      Acá queda <b>cada cosa que hizo cada persona</b> en la aplicación: qué cambió, cuándo, desde dónde y con
      qué permiso. Lo que solo se mira no queda.
    </p>
    <p>
      Lo que borra, anula o quita va en <b>rojo</b>; lo que se intentó y <b>no se hizo</b>, en amarillo.
    </p>
    <p>Nadie puede cambiar ni borrar una entrada desde la aplicación.</p>
  </Help>
);

const Clear = (): JSX.Element | null => {
  const store = useActivity();
  if (!store.setCount.value) return null;
  return (
    <Button
      variant="plain"
      size="sm"
      icon="x"
      class={filters.clear}
      onClick={() => void store.clearFilters()}
    >
      Quitar los filtros
    </Button>
  );
};

export const AuditDesktop = (): JSX.Element => {
  const { notices } = useActivity();
  return (
    <Columns
      side={<ActivitySide />}
      sideWidth="440px"
      mainRows={`${notices.length ? "auto " : ""}auto auto minmax(0, 1fr)`}
    >
      <PermissionNotices notices={notices} place="activity" />
      <div class={styles.tools}>
        <OutcomeFilter />
        <WhatHelp />
        <DatesFilter />
        <Clear />
      </div>
      <div class={styles.tools}>
        <FilterChips />
      </div>
      <ActivityList />
    </Columns>
  );
};
