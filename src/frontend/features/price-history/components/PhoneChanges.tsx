// CU-04 RF-LP-07
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { List, ListItem } from "@modules/ui-kit/client/ui/index";
import type { PriceChange } from "@shared/lists/types";
import { useHistory } from "../useHistory";
import { ChangeCell } from "./ChangeCell";
import { useOpenProduct } from "./useOpenProduct";

// «$ 8.990 → $ 9.420», only the new one, or only the old one.
const Prices = ({ change: { before, now } }: { change: PriceChange }): JSX.Element => {
  if (before !== null && now !== null)
    return (
      <>
        <span class={text.strike}>{formatMoney(before)}</span>
        {` → ${formatMoney(now)}`}
      </>
    );
  return <>{now !== null ? formatMoney(now) : `Antes ${formatMoney(before ?? 0)}`}</>;
};

// Each product in a list; one of the catalog opens its screen.
export const PhoneChanges = (): JSX.Element | null => {
  const history = useHistory();
  const open = useOpenProduct();
  if (!history.rows.value.length) return null;
  return (
    <List key={`${history.openId.value ?? ""}-${history.kind.value}`}>
      {history.rows.value.map((change) => {
        const onClick = open(change);
        return (
          <ListItem key={change.code} end={<ChangeCell change={change} />} {...(onClick ? { onClick } : {})}>
            <span class={text.row}>{change.name}</span>
            <span class={`${text.quieter} ${text.num}`}>
              <Prices change={change} />
            </span>
          </ListItem>
        );
      })}
    </List>
  );
};
