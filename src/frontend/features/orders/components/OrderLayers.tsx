// CU-06 CU-12 RF-CO-01 RF-US-06 RF-VE-10
import type { JSX } from "preact";
import { CalendarPopover } from "@modules/ui-kit/client/ui/index";
import { scanSample } from "@domain/CameraSample/scanSample";
import { ProductCameraLayers } from "@domain/ProductCamera/ProductCameraLayers";
import { addDays } from "@modules/es-ar/shared/addDays";
import { arrivalQuick } from "../arrivalQuick";
import { lineKey } from "../lineKey";
import { useOrder } from "../useOrder";
import { DiscountSheet } from "./DiscountSheet";
import { LineSheet } from "./LineSheet";

// RF-US-06: scanning adds the product read; an unknown code is associated first (RF-VE-10).
const Scan = (): JSX.Element => {
  const order = useOrder();
  const products = order.supplierProducts.value;
  const scan = {
    products,
    sample: scanSample({ screen: "orders", products }),
    onFound: order.add,
    onClose: () => (order.isScanning.value = false),
  };
  return (
    <ProductCameraLayers scan={scan} onSaveBarcode={(product, code) => order.saveBarcode(product.id, code)} />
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

// The windows the order opens: scan, the calendar of the expected day and, on the phone, the discounts' sheet or a line's.
export const OrderLayers = (): JSX.Element => {
  const order = useOrder();
  const anchor = order.calendarAnchor.value;
  const line = order.order.value.lines.find((each) => lineKey(each) === order.sheetLine.value);
  return (
    <>
      {order.isScanning.value && <Scan />}
      {anchor && <Calendar anchor={anchor} />}
      {order.isDiscountOpen.value && <DiscountSheet onClose={() => (order.isDiscountOpen.value = false)} />}
      {line && <LineSheet line={line} onClose={() => (order.sheetLine.value = null)} />}
    </>
  );
};
