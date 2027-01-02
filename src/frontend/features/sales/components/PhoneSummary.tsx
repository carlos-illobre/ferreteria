// CU-10 RF-VE-09 RF-VE-12 RF-VE-13
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { CountUp, Hero, Pill, Stat, Stats } from "@modules/ui-kit/client/ui/index";
import { sumBy } from "@shared/arrays/sumBy";
import { soldDigital, soldTotal, soldWith } from "@shared/sales/cashTotals";
import type { CashClose, CashOpening, SalesDay } from "@shared/sales/types";
import { cashState } from "../cashState";
import { hasMoves } from "../hasMoves";
import { soldLabel } from "../soldLabel";
import { useSales } from "../useSales";
import { ClosedAlone } from "./ClosedAlone";
import { LateNotice } from "./LateNotice";
import { OpenedAlone } from "./OpenedAlone";
import { PhoneMore } from "./PhoneMore";
import styles from "./SalesPhone.module.css";

// «Cerrada · faltaron $ 2.000» (what the count found, in all), or «Caja cerrada».
const ClosedPill = ({ differences }: CashClose): JSX.Element => {
  const net = sumBy(differences, ({ amount }) => amount);
  const text = `Cerrada · ${net < 0 ? "faltaron" : "sobraron"} ${formatMoney(Math.abs(net)).replace(" ", "\u00a0")}`;
  return (
    <Pill tone={differences.length ? "urgent" : "success"} class={styles.wide}>
      {differences.length ? text : "Caja cerrada"}
    </Pill>
  );
};

// «caja abierta desde las 08:30 · cambio $ 25.000»; one that opened by itself says when under it.
const openText = ({ time, change, isAutomatic }: CashOpening): string =>
  `caja abierta${isAutomatic ? "" : ` desde las ${time}`} · cambio ${formatMoney(change).replace(" ", "\u00a0")}`;

// Closed: a pill with how it went; open: how many sales and since when; or not opened yet.
const State = ({ day }: { day: SalesDay }): JSX.Element => {
  if (day.close) return <ClosedPill {...day.close} />;
  if (day.uncounted) return <>Falta contar la plata de ese día</>;
  if (!day.opening) return <>La caja todavía no se abrió</>;
  const live = useSales().sold.value.filter((sale) => !sale.voidNote).length;
  return <>{`${countText(live, "venta")} · ${openText(day.opening)}`}</>;
};

// What was sold, how the cash register is, cash and digital.
export const PhoneSummary = (): JSX.Element => {
  const store = useSales();
  const [day, sold] = [store.day.value, store.sold.value];
  return (
    <>
      <Hero label={soldLabel(store)} note={<State day={day} />}>
        <CountUp value={soldTotal(sold)} />
      </Hero>
      {cashState(day) === "uncounted" ? <ClosedAlone /> : <LateNotice />}
      <OpenedAlone />
      <Stats class={styles.stats}>
        <Stat class={styles.stat} label="Efectivo">
          {formatMoney(soldWith(sold, "cash"))}
        </Stat>
        <Stat class={styles.stat} label="Digital">
          {formatMoney(soldDigital(sold))}
        </Stat>
      </Stats>
      {(day.sales.length > 0 || hasMoves(day)) && <PhoneMore />}
    </>
  );
};
