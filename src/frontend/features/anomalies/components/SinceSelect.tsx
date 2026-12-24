// CU-03 RF-AN-01
import type { JSX } from "preact";
import { Select } from "@modules/ui-kit/client/ui/index";
import type { AnomalySinceFilter } from "../createAnomalies";
import { useAnomalies } from "../useAnomalies";
import styles from "./AnomaliesDesktop.module.css";

const options: { value: AnomalySinceFilter; label: string }[] = [
  { value: "all", label: "Todas las fechas" },
  { value: "0", label: "Hoy" },
  { value: "1", label: "Desde ayer" },
  { value: "7", label: "Últimos 7 días" },
];

// The date filter (CU-03: by kind and by date).
export const SinceSelect = (): JSX.Element => {
  const store = useAnomalies();
  return (
    <span class={styles.when}>
      <Select
        options={options}
        value={store.since.value}
        label="Cuándo"
        onChange={(since) => void store.pickSince(since)}
      />
    </span>
  );
};
