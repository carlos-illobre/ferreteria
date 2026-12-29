// CU-10 RF-VE-08
import type { JSX } from "preact";
import { Notice, Skeleton } from "@modules/ui-kit/client/ui/index";
import type { MoneyBack } from "../useMoneyBack";

// How much to give back to the customer, said before confirming.
export const MoneyBackNotice = ({ money }: { money: MoneyBack }): JSX.Element | null => {
  if (money.isLoading) return <Skeleton height="40px" />;
  if (money.text === null) return null;
  return (
    <Notice tone={money.parts.length ? "urgent" : "info"} icon="hand-coins" iconSize="m" isInline>
      {money.text}
    </Notice>
  );
};
