// CU-10 RF-VE-05 RF-VE-08 RF-VE-09 RF-VE-12 RF-VE-13
import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { useViewport } from "@lib/ui/index";
import { getSalesData } from "./api";
import { SalesHeadActions } from "./components/SalesHeadActions";
import { SalesDesktop } from "./components/SalesDesktop";
import { SalesLayers } from "./components/SalesLayers";
import { SalesPhone } from "./components/SalesPhone";
import { createSales, type Sales } from "./createSales";
import { SalesContext } from "./SalesContext";

// Ventas del día y caja: what was sold today (or another day), voids and returns, paper sales, and
// opening and closing the cash register.
export const SalesScreen = (): JSX.Element | null => {
  const [sales, setSales] = useState<Sales | null>(null);
  const isPhone = useViewport().isPhone.value;
  useLayoutEffect(() => {
    void getSalesData().then((data) => setSales(createSales(data)));
  }, []);
  if (!sales) return null;
  return (
    <SalesContext.Provider value={sales}>
      <SalesHeadActions />
      {isPhone ? <SalesPhone /> : <SalesDesktop />}
      <SalesLayers />
    </SalesContext.Provider>
  );
};
