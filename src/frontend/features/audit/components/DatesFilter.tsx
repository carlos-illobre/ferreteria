// P-21 RF-AU-19: the dates of the list: a quick span, or two days on the calendar.
import type { JSX } from "preact";
import { DateField, Select } from "@modules/ui-kit/client/ui/index";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { ActivityDates } from "@shared/audit/types";
import { useActivity } from "../useActivity";
import styles from "./ActivityFilters.module.css";

type DatesChoice = Exclude<ActivityDates, object> | "between";

const options: { value: DatesChoice; label: string }[] = [
  { value: "all", label: "Todas las fechas" },
  { value: "today", label: "Hoy" },
  { value: "yesterday", label: "Desde ayer" },
  { value: "week", label: "Últimos 7 días" },
  { value: "month", label: "Últimos 30 días" },
  { value: "between", label: "Entre dos fechas" },
];

const Between = ({ dates }: { dates: { from: string; to: string } }): JSX.Element => {
  const store = useActivity();
  const { today } = store.choices;
  return (
    <span class={styles.between}>
      <DateField
        label="Desde"
        value={dates.from}
        today={today}
        max={dates.to}
        onPick={(from) => void store.filter({ dates: { ...dates, from } })}
      />
      <span class={styles.dash}>a</span>
      <DateField
        label="Hasta"
        value={dates.to}
        today={today}
        min={dates.from}
        max={today}
        onPick={(to) => void store.filter({ dates: { ...dates, to } })}
      />
    </span>
  );
};

export const DatesFilter = (): JSX.Element => {
  const store = useActivity();
  const { dates } = store.filters.value;
  const { today } = store.choices;
  // «Entre dos fechas» starts on the last week.
  const pick = (value: DatesChoice): void =>
    void store.filter({ dates: value === "between" ? { from: addDays(today, -6), to: today } : value });
  return (
    <span class={styles.dates}>
      <Select
        options={options}
        value={typeof dates === "object" ? "between" : dates}
        label="Fechas"
        onChange={pick}
      />
      {typeof dates === "object" && <Between dates={dates} />}
    </span>
  );
};
