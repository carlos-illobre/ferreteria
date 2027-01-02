// CU-10 RF-VE-05 RF-VE-08 RF-VE-09 RF-VE-12 RF-VE-13
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { getSalesData, onSaleRecorded } from "./api";
import { SalesHeadActions } from "./components/SalesHeadActions";
import { SalesDesktop } from "./components/SalesDesktop";
import { SalesLayers } from "./components/SalesLayers";
import { SalesPhone } from "./components/SalesPhone";
import { createSales } from "./createSales";
import { SalesContext, type SalesStore } from "./SalesContext";
import { salesActions } from "./salesActions";
import { takeDayToShow } from "./takeDayToShow";
import { takeFromAddress } from "./takeFromAddress";

const loadSales = async (): Promise<SalesStore> => {
  const sales = createSales(await getSalesData());
  const store = { ...sales, ...salesActions(sales) };
  const day = takeDayToShow();
  const saleId = takeFromAddress("sale");
  if (day) await store.showDay(day);
  if (store.day.value.sales.some(({ id }) => id === saleId))
    store.layer.value = { kind: "sale", saleId: String(saleId) };
  return store;
};

// Ventas del día y caja: what was sold today (or another day), voids and returns, paper sales, and
// opening and closing the cash register.
export const SalesScreen = (): JSX.Element | null => {
  const sales = useLoaded(loadSales, [], { isBeforePaint: true });
  useEffect(() => sales && onSaleRecorded(() => void sales.refresh()), [sales]);
  const isPhone = useViewport().isPhone.value;
  if (!sales) return null;
  return (
    <SalesContext.Provider value={sales}>
      <SalesHeadActions />
      {isPhone ? <SalesPhone /> : <SalesDesktop />}
      <SalesLayers />
    </SalesContext.Provider>
  );
};
