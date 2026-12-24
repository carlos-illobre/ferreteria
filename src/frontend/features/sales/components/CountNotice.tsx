// CU-10 RF-VE-09
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Notice } from "@modules/ui-kit/client/ui/index";
import type { CashDifference } from "@shared/sales/types";
import { methodPlace } from "../methodPlace";

const Difference = ({
  difference,
  isFirst,
}: {
  difference: CashDifference;
  isFirst: boolean;
}): JSX.Element => {
  const place = methodPlace[difference.paymentMethod];
  const where = isFirst ? `${place.charAt(0).toUpperCase()}${place.slice(1)}` : ` y ${place}`;
  return (
    <>
      {`${where} ${difference.amount < 0 ? "faltan" : "sobran"} `}
      <b>{formatMoney(Math.abs(difference.amount))}</b>
    </>
  );
};

// What the count found different, live as it is typed: it can be closed anyway.
export const CountNotice = ({ differences }: { differences: CashDifference[] }): JSX.Element => {
  if (!differences.length)
    return (
      <Notice tone="success" icon="circle-check" iconSize="m" isInline>
        Todo coincide con lo esperado.
      </Notice>
    );
  return (
    <Notice tone="urgent" icon="triangle-alert" iconSize="m" isInline>
      {differences.map((difference, index) => (
        <Difference key={difference.paymentMethod} difference={difference} isFirst={!index} />
      ))}
      . Podés cerrar igual: queda anotado en Anomalías.
    </Notice>
  );
};
