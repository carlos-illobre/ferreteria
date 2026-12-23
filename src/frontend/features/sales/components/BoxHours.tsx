// CU-10 RF-VE-12
import type { JSX } from "preact";
import { Disclosure } from "@modules/ui-kit/client/ui/index";
import { useSales } from "../useSales";
import { HourBars } from "./HourBars";
import styles from "./HourBars.module.css";

// Folded at the bottom of the cash register card, open.
export const BoxHours = (): JSX.Element => (
  <Disclosure
    summary="Ventas por hora"
    value={`Más movimiento: ${useSales().day.value.busiest}`}
    isOpen
    isInCard
  >
    <HourBars class={styles.inBox} />
  </Disclosure>
);
