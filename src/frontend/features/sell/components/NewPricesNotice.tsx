// CU-09
// RF-PR-13: the sale was not charged because prices changed; the seller checks and taps «Cobrar» again.
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { useSell } from "../useSell";
import styles from "./NewPricesNotice.module.css";

const whatOf = (count: number): string =>
  count === 1 ? "Cambió el precio de 1 producto" : `Cambiaron los precios de ${count} productos`;

export const NewPricesNotice = (): JSX.Element | null => {
  const count = Object.keys(useSell().oldPrices.value).length;
  if (!count) return null;
  return (
    <Notice tone="urgent" icon="tag" class={styles.notice}>
      <b>{whatOf(count)}</b>
      {". No se cobró: revisá el total nuevo y volvé a tocar Cobrar."}
    </Notice>
  );
};
