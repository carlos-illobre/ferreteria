// CU-12 RF-CO-01 RF-CO-05 RF-IN-07 RF-LP-16 RF-US-22
import type { JSX } from "preact";
import { ActionBar, Button, Card, Stack } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { canDo } from "@domain/Access/canDo";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { chainPercent, chainSaid, chainText } from "@shared/orders/chainText";
import type { OrderStatus } from "@shared/orders/types";
import { isAwaited } from "../orderLook";
import { arrivalText } from "../orderStatusText";
import { useOrder } from "../useOrder";
import { DiscountHint } from "./OrderDiscount";
import { OrderFind } from "./OrderFind";
import { OrderNotice } from "./OrderNotice";
import { OrderTotals } from "./OrderTotals";
import { PhoneLines } from "./PhoneLines";
import { ReceiveButton } from "./ReceiveButton";
import { SendButton } from "./SendButton";
import { SuggestBar } from "./SuggestBar";
import styles from "./OrderPhone.module.css";

// What the discounts are; while they can be changed, tapped they open their sheet.
const Discount = (): JSX.Element => {
  const order = useOrder();
  const chain = order.order.value.discounts;
  const written = `${chainText(chain)} %`;
  return (
    <span class={styles.discount}>
      {order.isDraft.value || order.canCorrect.value ? (
        <Button
          variant="soft"
          icon="pen-line"
          label={`Cambiar el descuento: ${chainSaid(chain)}`}
          onClick={() => {
            order.isCorrecting.value = true;
            order.isDiscountOpen.value = true;
          }}
        >
          {written}
        </Button>
      ) : (
        <span class={`${text.row} ${text.num}`}>{written}</span>
      )}
      {chain.length > 1 && <span class={text.quieter}>{`Descuento real ${chainPercent(chain)}`}</span>}
      <DiscountHint />
    </span>
  );
};

// The discount and, in a tap, the calendar with the shortcuts.
const Terms = (): JSX.Element => {
  const order = useOrder();
  const { expectedOn } = order.order.value;
  const isDraft = order.isDraft.value;
  const when = isDraft
    ? expectedOn
      ? `Actualizar llegada (${dayMonth(expectedOn)})`
      : "Agregar llegada"
    : arrivalText(order.order.value);
  return (
    <Card>
      <div class={styles.terms}>
        <span class={`${text.quiet} ${styles.label}`}>Descuento</span>
        <Discount />
        {isDraft ? (
          <Button
            variant="plain"
            size="sm"
            icon="calendar"
            onClick={(event) => (order.calendarAnchor.value = event.currentTarget as HTMLElement)}
          >
            {when}
          </Button>
        ) : (
          <span class={text.quiet}>{when}</span>
        )}
      </div>
    </Card>
  );
};

// The main action in the bar: send it, receive it (with «Recibir mercadería»), or where it is once closed.
const barOf = (status: OrderStatus): JSX.Element | null => {
  if (status === "draft") return <SendButton />;
  if (!isAwaited(status)) return <OrderNotice />;
  return canDo("receive.save") ? <ReceiveButton hasIcon={false} /> : null;
};

const Bar = (): JSX.Element | null => {
  const action = barOf(useOrder().order.value.status);
  return action && <ActionBar>{action}</ActionBar>;
};

// The phone: the same as the computer in one column; a line is tapped to change it.
export const OrderPhone = (): JSX.Element => {
  const order = useOrder();
  const isDraft = order.isDraft.value;
  // One column as wide as the screen, so the widest card does not push it wider and get clipped.
  return (
    <Stack isOneColumn>
      {isDraft && <OrderFind />}
      <Terms />
      {/* Always in its place, empty while a draft. */}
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
