import type { JSX } from "preact";
import { Amount, Card, GroupHead, Hero, useFlash } from "@lib/ui/index";
import { useSell } from "../useSell";
import { ChargeButton } from "./ChargeButton";
import { CustomerBox } from "./CustomerBox";
import { InvoiceGroup } from "./InvoiceGroup";
import { PaymentGroup } from "./PaymentGroup";
import { TotalWhy } from "./TotalWhy";
import { useMoreFade } from "./useMoreFade";
import styles from "./PayCard.module.css";

// The total, how it comes out, the invoice and the customer scroll; how to pay and «Cobrar» stay in sight.
export const PayCard = (): JSX.Element => {
  const sell = useSell();
  const body = useMoreFade<HTMLDivElement>(styles.isMore ?? "");
  const total = useFlash<HTMLSpanElement>(sell.total.value);
  return (
    <Card tag="aside" isPop class={styles.card}>
      <div ref={body} class={styles.body}>
        <Hero label="Total" size="md" numberRef={total} isKept>
          <Amount value={sell.total.value} />
        </Hero>
        <TotalWhy hasTotal={false} />
        <InvoiceGroup />
        <div class={styles.group}>
          <GroupHead as="span" isFlush>
            Cliente
          </GroupHead>
          <CustomerBox />
        </div>
      </div>
      <div class={styles.foot}>
        <PaymentGroup />
        <ChargeButton />
      </div>
    </Card>
  );
};
