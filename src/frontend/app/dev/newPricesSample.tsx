// RF-PR-13: Vender after «Cobrar» when the server had other prices.
import { signal } from "@preact/signals";
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useViewport } from "@lib/ui/index";
import { customers } from "@domain/mocks/customers";
import { linkedPhoneOwner } from "@domain/mocks/linkedPhoneOwner";
import { pricingSettings } from "@domain/mocks/pricingSettings";
import { products } from "@domain/mocks/products";
import { SellDesktop } from "@features/sell/components/SellDesktop";
import { SellPhone } from "@features/sell/components/SellPhone";
import { createSell } from "@features/sell/createSell";
import { paymentMethods } from "@features/sell/mocks/paymentMethods";
import { newPrices } from "@features/sell/mocks/newPrices";
import { saleWithFourLines } from "@features/sell/mocks/saleWithFourLines";
import { SellContext, type SellStore } from "@features/sell/SellContext";
import { sellActions } from "@features/sell/sellActions";
import styles from "./newPricesSample.module.css";

// The silicone has a price by hand: it went up too, but its line does not change.
const sale = {
  ...saleWithFourLines,
  lines: saleWithFourLines.lines.map((line) =>
    line.productId === "p6" ? { ...line, manualPrice: 8000 } : line,
  ),
};

const createStore = (): SellStore => {
  const data = {
    sale,
    customers,
    paymentMethods,
    settings: pricingSettings,
    manualPrices: {},
    phoneOwner: linkedPhoneOwner,
  };
  const sell = createSell(data, signal(products));
  const store = { ...sell, ...sellActions(sell) };
  store.showNewPrices(newPrices);
  return store;
};

// «Cobrar» again charges it, as in /sell.
export const NewPricesSample = (): JSX.Element => {
  const [store] = useState(createStore);
  return (
    <div class={styles.screen}>
      <SellContext.Provider value={store}>
        {useViewport().isPhone.value ? <SellPhone /> : <SellDesktop />}
      </SellContext.Provider>
    </div>
  );
};
