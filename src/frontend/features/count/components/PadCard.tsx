// CU-11 RF-IN-04
import type { JSX } from "preact";
import { Help } from "@lib/ui/index";
import { CountedNumber } from "./CountedNumber";
import { Keypad } from "./Keypad";
import { SaveButton } from "./SaveButton";
import card from "./countCard.module.css";
import text from "./countText.module.css";
import styles from "./Pad.module.css";

// «¿Cuántos hay?»: what was counted replaces the stock, whatever it was.
export const PadCard = (): JSX.Element => (
  <div class={`${card.card} ${styles.pad}`}>
    <div class={card.head}>
      <h2 class={text.section}>¿Cuántos hay?</h2>
      <Help title="La cantidad">
        <p>
          Escribí lo que contaste en el estante, con el teclado o con los números de la computadora. Lo que
          había antes no importa: se reemplaza.
        </p>
      </Help>
    </div>
    <div class={`${card.body} ${styles.body}`}>
      <CountedNumber />
      <Keypad />
    </div>
    <div class={styles.foot}>
      <SaveButton />
    </div>
  </div>
);
