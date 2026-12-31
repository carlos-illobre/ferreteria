// CU-12 RF-CO-05 RF-LP-16 RF-IN-07
import type { JSX } from "preact";
import { Columns } from "@modules/ui-kit/client/ui/index";
import { useOrder } from "../useOrder";
import { OrderFind } from "./OrderFind";
import { OrderLinesTable } from "./OrderLinesTable";
import { OrderSide } from "./OrderSide";
import { SuggestBar } from "./SuggestBar";

// The lines on the left, with the search and the suggested products over them while it is a draft; on
// the right, the discount, the day it arrives, the totals and what comes next. Once sent, only the
// lines, from the top.
export const OrderDesktop = (): JSX.Element => {
  const isDraft = useOrder().isDraft.value;
  return (
    <Columns
      side={<OrderSide />}
      sideWidth="clamp(300px, 24vw, 340px)"
      canStack
      gap="s5"
      mainRows={isDraft ? "auto auto minmax(0, 1fr)" : "minmax(0, max-content)"}
    >
      {isDraft && <OrderFind />}
      {isDraft && <SuggestBar />}
      <OrderLinesTable />
    </Columns>
  );
};
