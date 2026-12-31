// CU-10
// «Faltaron $ 2.000 en efectivo: quedó en Anomalías.» (RF-VE-09).
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import type { CashDifference } from "@shared/sales/types";
import { methodPlace } from "../methodPlace";

const verb = (amount: number, isFirst: boolean): string => {
  const word = amount < 0 ? "faltaron" : "sobraron";
  return isFirst ? `${word.charAt(0).toUpperCase()}${word.slice(1)} ` : ` y ${word} `;
};

export const CloseDifferences = ({ differences }: { differences: CashDifference[] }): JSX.Element => (
  <>
    {differences.map(({ paymentMethod, amount }, index) => (
      <span key={paymentMethod}>
        {verb(amount, !index)}
        <b>{formatMoney(Math.abs(amount)).replace(" ", "\u00a0")}</b>
        {` ${methodPlace[paymentMethod]}`}
      </span>
    ))}
    : quedó en Anomalías.
  </>
);
