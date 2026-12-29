// CU-14 RF-CC-02 RF-CC-03 RF-CC-04
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { List, ListItem, Thumb, Tile } from "@modules/ui-kit/client/ui/index";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import { accountLinePrice } from "@shared/customers/accountLinePrice";
import { quantityText } from "../accountText";
import { useAccount } from "../useAccount";
import text from "@modules/ui-kit/client/theme/text.module.css";

// What the customer owes, a product per item; touching one opens its calculation.
export const PhoneLines = (): JSX.Element => {
  const store = useAccount();
  return (
    <List>
      {store.account.value.lines.map((line, index) => {
        const product = store.products.value.find(({ id }) => id === line.productId);
        if (!product) return null;
        const amount = accountLinePrice(line, product) * line.quantity;
        return (
          <ListItem
            key={`${line.date}-${line.productId}`}
            lead={<Thumb src={product.photoUrl} />}
            end={<span class={`${text.row} ${text.num}`}>{formatMoney(amount)}</span>}
            onClick={() => (store.openLine.value = index)}
          >
            <span class={text.row}>{product.name}</span>
            <span class={text.quieter}>
              {`${line.date} · ${quantityText(line, product)}${line.manualPrice === null ? "" : " · a mano"}`}
            </span>
          </ListItem>
        );
      })}
    </List>
  );
};

// What the customer paid, with what each payment paid off (the computer's «Lo que canceló»).
export const PhonePayments = (): JSX.Element => (
  <List>
    {useAccount().account.value.payments.map((payment, index) => (
      <ListItem
        key={`${payment.date}-${index}`}
        lead={<Tile icon="hand-coins" />}
        end={<span class={`${text.row} ${text.num}`}>{formatMoney(payment.amount)}</span>}
      >
        <span class={text.row}>{payment.date}</span>
        <span class={text.quieter}>{`${paymentLook[payment.method].name} · ${payment.covered}`}</span>
      </ListItem>
    ))}
  </List>
);
