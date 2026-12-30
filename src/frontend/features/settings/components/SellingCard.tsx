// CU-02 RF-VE-15: «Confirmar antes de cobrar», for whoever may sell, on every device.
import type { JSX } from "preact";
import { chargeAsk } from "@domain/ChargeAsk/chargeAsk";
import { Card, Setting, Switch } from "@modules/ui-kit/client/ui/index";
import { chooseChargeAsk } from "../chooseChargeAsk";
import styles from "./LookCard.module.css";

const name = "Confirmar antes de cobrar";

export const SellingCard = (): JSX.Element => (
  <Card title="Al vender">
    <div class={styles.box}>
      <Setting
        name={name}
        icon="shopping-cart"
        detail="Muestra el total y cómo paga antes de cobrar."
        control={<Switch isOn={chargeAsk.isOn()} label={name} onChange={chooseChargeAsk} />}
      />
    </div>
  </Card>
);
