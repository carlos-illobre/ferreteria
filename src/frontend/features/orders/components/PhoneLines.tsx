// CU-12 RF-CO-05 RF-LP-16 RNF-06
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { List, ListItem } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { lineListPrice, lineNet } from "@shared/orders/orderTotals";
import type { OrderLine } from "@shared/orders/types";
import { lineKey } from "../lineKey";
import { useOrder } from "../useOrder";
import { EmptyOrder } from "./EmptyOrder";
import { LineTags } from "./LineTags";
import { LineThumb } from "./LineThumb";

const Line = ({ line }: { line: OrderLine }): JSX.Element => {
  const order = useOrder();
  const { discount } = order.order.value;
  const own = line.discount !== null ? ` · desc. ${formatPercent(line.discount)}` : "";
  const open = order.isDraft.value ? () => (order.sheetLine.value = lineKey(line)) : undefined;
  return (
    <ListItem
      lead={<LineThumb line={line} />}
      end={<span class={`${text.row} ${text.num}`}>{formatMoney(lineNet(line, discount))}</span>}
      {...(open ? { onClick: open } : {})}
    >
      <span class={text.row}>{line.name}</span>
      <span class={text.quieter}>
        {`${line.quantity} × ${formatMoney(lineListPrice(line))}${own}`}
        <LineTags line={line} />
      </span>
    </ListItem>
  );
};

// The lines in one column; a draft's open their sheet.
export const PhoneLines = (): JSX.Element => {
  const { lines } = useOrder().order.value;
  if (!lines.length) return <EmptyOrder />;
  return (
    <List>
      {lines.map((line) => (
        <Line key={lineKey(line)} line={line} />
      ))}
    </List>
  );
};
