// CU-10 RF-VE-09 RF-VE-12 RF-VE-13
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { CountUp, Hero, Pill, Stat, Stats } from "@modules/ui-kit/client/ui/index";
import { sumBy } from "@shared/arrays/sumBy";
import { soldDigital, soldTotal, soldWith } from "@shared/sales/cashTotals";
import type { CashClose, SalesDay } from "@shared/sales/types";
import { hasMoves } from "../hasMoves";
import { useSales } from "../useSales";
import { DayBar } from "./DayBar";
import { LateNotice } from "./LateNotice";
import { PhoneMore } from "./PhoneMore";
import styles from "./SalesPhone.module.css";

// «Cerrada · faltaron $ 2.000» (what the count found, in all), or «Caja cerrada».
const ClosedPill = ({ differences }: CashClose): JSX.Element => {
  const net = sumBy(differences, ({ amount }) => amount);
  const text = `Cerrada · ${net < 0 ? "faltaron" : "sobraron"} ${formatMoney(Math.abs(net))}`;
  return (
    <Pill tone={differences.length ? "urgent" : "success"} class={styles.wide}>
      {differences.length ? text : "Caja cerrada"}
    </Pill>
  );
};

// Closed: a pill with how it went; open: how many sales and since when; or not opened yet.
const State = ({ day }: { day: SalesDay }): JSX.Element => {
  if (day.close) return <ClosedPill {...day.close} />;
  if (!day.opening) return <>La caja todavía no se abrió</>;
  const live = day.sales.filter((sale) => !sale.voidNote).length;
  return (
    <>{`${countText(live, "venta")} · caja abierta desde las ${day.opening.time} · cambio ${formatMoney(day.opening.change)}`}</>
  );
};

// What was sold, how the cash register is, cash and digital.
export const PhoneSummary = (): JSX.Element => {
  const day = useSales().day.value;
  return (
    <>
      <DayBar />
      <Hero label={day.pastLabel ? "Vendido ese día" : "Vendido hoy"} note={<State day={day} />}>
        <CountUp value={soldTotal(day.sales)} />
      </Hero>
      <LateNotice />
      <Stats class={styles.stats}>
        <Stat class={styles.stat} label="Efectivo">
          {formatMoney(soldWith(day.sales, "cash"))}
        </Stat>
        <Stat class={styles.stat} label="Digital">
          {formatMoney(soldDigital(day.sales))}
        </Stat>
      </Stats>
      {(day.sales.length > 0 || hasMoves(day)) && <PhoneMore />}
    </>
  );
};
