// CU-12 RF-CO-01 RF-CO-05 RF-IN-07 RF-LP-16
import type { JSX } from "preact";
import { ActionBar, Button, Card, Stack } from "@lib/ui/index";
import text from "@lib/theme/text.module.css";
import { dayMonth } from "@shared/dates/dayMonth";
import { isAwaited } from "../orderLook";
import { arrivalText } from "../orderStatusText";
import { useOrder } from "../useOrder";
import { OrderFind } from "./OrderFind";
import { OrderNotice } from "./OrderNotice";
import { OrderTotals } from "./OrderTotals";
import { PercentInput } from "./PercentInput";
import { PhoneLines } from "./PhoneLines";
import { ReceiveButton } from "./ReceiveButton";
import { SendButton } from "./SendButton";
import { SuggestBar } from "./SuggestBar";
import styles from "./OrderPhone.module.css";

// The discount and, in a tap, the calendar with the shortcuts (docs/ux/maqueta phone/order #whenP).
const Terms = (): JSX.Element => {
  const order = useOrder();
  const { discount, expectedOn } = order.order.value;
  const isDraft = order.isDraft.value;
  const when = isDraft
    ? `Cambiar llegada (${expectedOn ? dayMonth(expectedOn) : "sin fecha"})`
    : arrivalText(order.order.value);
  return (
    <Card>
      <div class={styles.terms}>
        <span class={`${text.quiet} ${styles.label}`}>Descuento</span>
        <PercentInput
          value={discount}
          label="Descuento"
          isLive
          isDisabled={!isDraft}
          onChange={order.setDiscount}
        />
        <Button
          variant="plain"
          size="sm"
          icon="calendar"
          isDisabled={!isDraft}
          onClick={(event) => (order.calendarAnchor.value = event.currentTarget as HTMLElement)}
        >
          {when}
        </Button>
      </div>
    </Card>
  );
};

// The main action in the bar: send it, receive it, or where it is once closed.
const Bar = (): JSX.Element => {
  const { status } = useOrder().order.value;
  return (
    <ActionBar>
      {status === "draft" && <SendButton />}
      {isAwaited(status) && <ReceiveButton hasIcon={false} />}
      {(status === "received" || status === "cancelled") && <OrderNotice />}
    </ActionBar>
  );
};

// The phone: the same as the computer in one column; a line is tapped to change it.
export const OrderPhone = (): JSX.Element => {
  const order = useOrder();
  const isDraft = order.isDraft.value;
  // One column as wide as the screen: the mockup's grows to the widest card and clips 15 px of it.
  return (
    <Stack isOneColumn>
      {isDraft && <OrderFind />}
      <Terms />
      {/* Always in its place, empty while a draft (the mockup's #phNote). */}
      <div>{isAwaited(order.order.value.status) && <OrderNotice />}</div>
      {isDraft && <SuggestBar />}
      <PhoneLines />
      <Card>
        <OrderTotals class={styles.totals} />
      </Card>
      <Bar />
    </Stack>
  );
};
