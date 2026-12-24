// CU-11 RF-IN-04
import type { JSX } from "preact";
import { Card, CardBody, Help } from "@modules/ui-kit/client/ui/index";
import { CountedNumber } from "./CountedNumber";
import { Keypad } from "./Keypad";
import { SaveButton } from "./SaveButton";
import card from "./countCard.module.css";
import look from "./countLook.module.css";
import styles from "./Pad.module.css";

const head = (
  <>
    <h2 class={look.section}>¿Cuántos hay?</h2>
    <Help title="La cantidad">
      <p>
        Escribí lo que contaste en el estante, con el teclado o con los números de la computadora. Lo que
        había antes no importa: se reemplaza.
      </p>
    </Help>
  </>
);

// «¿Cuántos hay?»: what was counted replaces the stock, whatever it was.
export const PadCard = (): JSX.Element => (
  <Card head={head} isHeadTight isFill isPop delay={80} class={styles.pad}>
    <CardBody isScroll class={card.body}>
      <CountedNumber />
      <Keypad />
    </CardBody>
    <div class={styles.foot}>
      <SaveButton />
    </div>
  </Card>
);
