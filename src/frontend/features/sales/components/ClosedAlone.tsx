// CU-10 RF-VE-09
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { weekdayName } from "@modules/es-ar/shared/weekdayName";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { useSales } from "../useSales";
import { LateNotice } from "./LateNotice";

// «Cerrada sola con la última venta · lun 18:42, sin contar.»: nobody knows whether the money matched, so it says neither. What there should have been then, only when
// something arrived later: the big number counts it.
export const ClosedAlone = (): JSX.Element | null => {
  const { date, uncounted } = useSales().day.value;
  if (!uncounted) return null;
  const { time, hasSale, expected, late } = uncounted;
  const when = `${weekdayName(date, true).toLowerCase()}\u00a0${time}`;
  return (
    <>
      <Notice icon="clock" iconSize="m" isInline>
        {`Cerrada sola ${hasSale ? "con la última venta" : "sin ventas"} · ${when}, sin contar.`}
        {late && ` Cuando se cerró tendría que haber ${formatMoney(expected).replace(" ", "\u00a0")}.`}
      </Notice>
      <LateNotice />
    </>
  );
};
