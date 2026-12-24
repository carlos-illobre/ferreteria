// P-21 RF-AU-19: the dates of the list: a quick span, or two days on the calendar, up to today: the day of now, asked
// again when «Entre dos fechas» is chosen and when the page comes back in view (S4 UI-13; no timer).
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { DateField, Select } from "@modules/ui-kit/client/ui/index";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { ActivityDates } from "@shared/audit/types";
import { activityToday } from "../activityToday";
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

// Today, again once the page is back in view (a screen left open overnight).
const useToday = (serverToday: string): [string, () => string] => {
  const now = (): string => activityToday(serverToday, new Date());
  const [today, setToday] = useState(now);
  useEffect(() => {
    const onVisible = (): void => {
      if (document.visibilityState === "visible") setToday(now());
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [serverToday]);
  return [
    today,
    () => {
      const fresh = now();
      setToday(fresh);
      return fresh;
    },
  ];
};

const Between = ({ dates, today }: { dates: { from: string; to: string }; today: string }): JSX.Element => {
  const store = useActivity();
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
  const [today, refresh] = useToday(store.choices.today);
  // «Entre dos fechas» starts on the last week, up to the day of now.
  const pick = (value: DatesChoice): void => {
    const day = refresh();
    void store.filter({ dates: value === "between" ? { from: addDays(day, -6), to: day } : value });
  };
  return (
    <span class={styles.dates}>
      <Select
        options={options}
        value={typeof dates === "object" ? "between" : dates}
        label="Fechas"
        onChange={pick}
      />
      {typeof dates === "object" && <Between dates={dates} today={today} />}
    </span>
  );
};
