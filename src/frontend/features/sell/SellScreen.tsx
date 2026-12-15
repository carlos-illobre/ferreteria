// CU-09 CU-07 CU-06 RF-US-07 RF-VE-01 RF-VE-02 RF-VE-03 RF-VE-04 RF-VE-07 RF-VE-10 RF-US-06 RF-IN-11 RF-PR-01 RF-PR-02 RF-PR-03 RF-PR-04 RF-PR-05 RF-PR-06 RF-PR-08 RF-PR-10 RF-PR-11
import type { JSX } from "preact";
import { useLoaded } from "@lib/store/useLoaded";
import { useViewport } from "@lib/ui/index";
import { getSellData, takeProductToAdd } from "./api";
import { CustomerDialog } from "./components/CustomerDialog";
import { ManualPriceDialog } from "./components/ManualPriceDialog";
import { SellDesktop } from "./components/SellDesktop";
import { SellLayers } from "./components/SellLayers";
import { SellPhone } from "./components/SellPhone";
import { createSell } from "./createSell";
import { SellContext, type SellStore } from "./SellContext";
import { sellActions } from "./sellActions";

// The sale in progress, with the product another screen sent to it (RF-US-07).
const loadSell = async (): Promise<SellStore> => {
  const data = await getSellData();
  const sell = createSell(data);
  const store = { ...sell, ...sellActions(sell) };
  const added = data.products.find(({ id }) => id === takeProductToAdd());
  if (added) store.addProduct(added);
  return store;
};

// Vender: put together what the customer takes and charge it.
export const SellScreen = (): JSX.Element | null => {
  const sell = useLoaded(loadSell);
  const isPhone = useViewport().isPhone.value;
  if (!sell) return null;
  return (
    <SellContext.Provider value={sell}>
      {isPhone ? <SellPhone /> : <SellDesktop />}
      <ManualPriceDialog />
      <CustomerDialog />
      <SellLayers />
    </SellContext.Provider>
  );
};
