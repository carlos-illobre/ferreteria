// RF-CF-04 ADR-0048 §6
import type { JSX } from "preact";
import { Button, ErrorText, Stepper, Switch } from "@modules/ui-kit/client/ui/index";
import { initialShopHours, type ShopDay } from "@shared/shopHours/shopHours";
import { shopHoursText } from "@shared/shopHours/shopHoursText";
import { HOURS_PROBLEM } from "../adminProblems";
import { boxIds } from "../boxIds";
import { dayNames } from "../dayNames";
import { useAdmin } from "../useAdmin";
import styles from "./ShopHoursBlock.module.css";

// «09:00».
const timeText = (minute: number): string =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

const Time = ({ day, moment, label }: { day: number; moment: keyof ShopDay; label: string }): JSX.Element => {
  const admin = useAdmin();
  return (
    <Stepper
      value={timeText(admin.typedHours.value[day]?.[moment] ?? 0)}
      unit="h"
      label={`${label} el ${dayNames[day]?.toLowerCase()}`}
      class={styles.time}
      onStep={(direction) => admin.stepDayTime(day, moment, direction)}
    />
  );
};

const Times = ({ day }: { day: number }): JSX.Element => (
  <span class={styles.times}>
    <Time day={day} moment="opens" label="Abre" />
    <span class={styles.to}>a</span>
    <Time day={day} moment="closes" label="Cierra" />
  </span>
);

const DayError = ({ day }: { day: number }): JSX.Element | null =>
  useAdmin().invalidDays.value.includes(day) ? (
    <ErrorText class={styles.error}>{HOURS_PROBLEM}</ErrorText>
  ) : null;

// One day: whether it opens and, if so, from when to when.
const Day = ({ day }: { day: number }): JSX.Element => {
  const admin = useAdmin();
  const isOpen = Boolean(admin.typedHours.value[day]);
  const isChanged = admin.changedDays.value.includes(day);
  return (
    <div id={boxIds.day(day)} class={`${styles.day} ${isChanged ? styles.isChanged : ""}`}>
      <span class={styles.name}>{dayNames[day]}</span>
      <span class={styles.open}>
        <Switch
          isOn={isOpen}
          label={`Abre el ${dayNames[day]?.toLowerCase()}`}
          onChange={(isOn) => admin.setDayOpen(day, isOn)}
        />
        <span class={styles.state}>{isOpen ? "Abre" : "Cerrado"}</span>
      </span>
      {isOpen && <Times day={day} />}
      <DayError day={day} />
    </div>
  );
};

// Under the days: the initial hours, or, once changed, the way back to them.
const Foot = (): JSX.Element => {
  const admin = useAdmin();
  const initial = shopHoursText(initialShopHours);
  if (shopHoursText(admin.typedHours.value) === initial)
    return <span class={styles.initial}>{`Inicial: ${initial}`}</span>;
  return (
    <Button variant="plain" size="sm" icon="rotate-ccw" class={styles.back} onClick={admin.hoursToInitial}>
      {`Volver a ${initial}`}
    </Button>
  );
};

// The shop's hours, one row per day, Monday first; the copies follow them.
export const ShopHoursBlock = (): JSX.Element => (
  <div class={styles.hours}>
    {[0, 1, 2, 3, 4, 5, 6].map((day) => (
      <Day key={day} day={day} />
    ))}
    <Foot />
  </div>
);
