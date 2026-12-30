// CU-09
// The invoice, the customer, how to pay and «Cobrar» stay in sight; how the total comes out scrolls when it is long. In a
// window too low for them all, the whole card scrolls.
import type { JSX } from "preact";
import { Amount, Card, GroupHead, Hero, MoreBelow, useFlash } from "@modules/ui-kit/client/ui/index";
import { useSell } from "../useSell";
import { ChargeButton } from "./ChargeButton";
import { CustomerBox } from "./CustomerBox";
import { InvoiceGroup } from "./InvoiceGroup";
import { NewPricesNotice } from "./NewPricesNotice";
import { OldPrice } from "./OldPrice";
import { PaymentGroup } from "./PaymentGroup";
import { TotalWhy } from "./TotalWhy";
import styles from "./PayCard.module.css";

// RF-PR-13: the total before the new prices, struck through under the new one.
const oldTotalOf = (old: number | null): JSX.Element | undefined =>
  old === null ? undefined : (
    <>
      {"Antes "}
      <OldPrice value={old} />
    </>
  );

export const PayCard = (): JSX.Element => {
  const sell = useSell();
  const total = useFlash<HTMLSpanElement>(sell.total.value);
  return (
    <Card tag="aside" isPop isScroll class={styles.card}>
      <div class={styles.body}>
        <NewPricesNotice />
        <Hero label="Total" size="md" numberRef={total} isKept note={oldTotalOf(sell.oldTotal.value)}>
          <Amount value={sell.total.value} />
        </Hero>
        <TotalWhy hasTotal={false} />
      </div>
      <MoreBelow />
      <div class={styles.kept}>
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
