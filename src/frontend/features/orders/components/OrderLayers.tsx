// CU-06 CU-12 RF-CO-01 RF-US-06 RF-VE-10
import type { JSX } from "preact";
import { CalendarPopover } from "@lib/ui/index";
import { scanSample } from "@domain/CameraSample/scanSample";
import { ProductCameraLayers } from "@domain/ProductCamera/ProductCameraLayers";
import { addDays } from "@shared/dates/addDays";
import { arrivalQuick } from "../arrivalQuick";
import { lineKey } from "../lineKey";
import { useOrder } from "../useOrder";
import { LineSheet } from "./LineSheet";

// RF-US-06: scanning adds the product read; an unknown code is associated first (RF-VE-10).
const Scan = (): JSX.Element => {
  const order = useOrder();
  const products = order.products.value;
  const scan = {
    products,
    sample: scanSample({ screen: "orders", products }),
    onFound: order.add,
    onClose: () => (order.isScanning.value = false),
  };
  return (
    <ProductCameraLayers
      phoneOwner={order.settings.phoneOwner}
      scan={scan}
      onSaveBarcode={(product, code) => order.saveBarcode(product.id, code)}
    />
  );
};

const Calendar = ({ anchor }: { anchor: HTMLElement }): JSX.Element => {
  const order = useOrder();
  const { today } = order.settings;
  return (
    <CalendarPopover
      anchor={anchor}
      value={order.order.value.expectedOn}
      today={today}
      min={addDays(today, 1)}
      title="Cuándo llega"
      quick={arrivalQuick(today)}
      onPick={order.setExpected}
      onClose={() => (order.calendarAnchor.value = null)}
    />
  );
};

// The windows the order opens: scan, the calendar of the expected day, a line's sheet on the phone.
export const OrderLayers = (): JSX.Element => {
  const order = useOrder();
  const anchor = order.calendarAnchor.value;
  const line = order.order.value.lines.find((each) => lineKey(each) === order.sheetLine.value);
  return (
    <>
      {order.isScanning.value && <Scan />}
      {anchor && <Calendar anchor={anchor} />}
      {line && <LineSheet line={line} onClose={() => (order.sheetLine.value = null)} />}
    </>
  );
};
