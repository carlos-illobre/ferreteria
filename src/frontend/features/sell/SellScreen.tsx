// CU-09 CU-07 CU-06 RF-US-07 RF-VE-01 RF-VE-02 RF-VE-03 RF-VE-04 RF-VE-07 RF-VE-10 RF-VE-15 RF-VE-18 RF-US-06 RF-IN-11 RF-PR-01 RF-PR-02 RF-PR-03 RF-PR-04 RF-PR-05 RF-PR-06 RF-PR-08 RF-PR-10 RF-PR-11 RF-PR-13 RF-GE-04
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { useDeviceCatalog } from "@domain/DeviceCatalog/useDeviceCatalog";
import { ChargeConfirm } from "./components/ChargeConfirm";
import { CustomerDialog } from "./components/CustomerDialog";
import { ManualPriceDialog } from "./components/ManualPriceDialog";
import { SellDesktop } from "./components/SellDesktop";
import { SellLayers } from "./components/SellLayers";
import { SellPhone } from "./components/SellPhone";
import { followUnits } from "./followUnits";
import { keepSale } from "./keptSale";
import { loadSell } from "./loadSell";
import { SellContext } from "./SellContext";

// Vender: put together what the customer takes and charge it. The products are the device's catalog (ADR-0029);
// the sale in progress is kept on the device while it changes (RF-GE-04).
export const SellScreen = (): JSX.Element | null => {
  const sell = useLoaded(loadSell);
  useDeviceCatalog();
  useEffect(() => (sell ? keepSale(sell) : undefined), [sell]);
  useEffect(() => (sell ? followUnits(sell) : undefined), [sell]);
  const isPhone = useViewport().isPhone.value;
  if (!sell) return null;
  return (
    <SellContext.Provider value={sell}>
      {isPhone ? <SellPhone /> : <SellDesktop />}
      <ManualPriceDialog />
      <CustomerDialog />
      <SellLayers />
      <ChargeConfirm />
    </SellContext.Provider>
  );
};
