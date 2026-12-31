// CU-09 RF-VE-04 RF-CC-01: a new customer without leaving the sale: saved as in Clientes, it stays chosen in the sale it was
// loaded for. Saved slowly, or later with «Reintentar», the sale may be another one (saleRef): it is only there to be chosen.
import { saveCustomer } from "@domain/NewCustomer/newCustomerApi";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { CustomerFields, CustomerSummary } from "@shared/customers/types";
import type { Customer } from "@shared/sell/types";
import type { CustomerPick, Sell } from "../createSell";
import { setCustomer } from "./setCustomer";

const customerOf = ({ id, name, invoiceType, canUseAccount }: CustomerSummary): Customer => ({
  ...{ id, name, invoiceType, canUseAccount },
  // Nothing owed yet.
  debt: null,
});

const choose = (store: Sell, customer: Customer, pick: CustomerPick): void => {
  setCustomer(store, customer);
  if (pick === "account" && customer.canUseAccount) store.paymentId.value = "account";
  showToast({ text: `Se cargó «${customer.name}» y quedó en la venta`, isOk: true });
};

export const addCustomer = async (store: Sell, fields: CustomerFields, pick: CustomerPick): Promise<void> => {
  const before = store.customer.value;
  const { saleRef } = store;
  const sale = saleRef.value;
  // Charged meanwhile it is another sale, also with products of its own already; being charged, it goes as it was taken.
  const isStillIt = (): boolean =>
    saleRef.value === sale && store.customer.value === before && !store.isCharging.value;
  const retriedText = `Se cargó «${fields.name}»: ya se puede elegir`;
  let isFirst = true;
  await saveOrRetry(
    async (key) => {
      const isNow = isFirst;
      isFirst = false;
      const customer = customerOf(await saveCustomer(fields, key));
      store.data.customers = [customer, ...store.data.customers];
      // «Reintentar» says it by itself.
      if (!isNow) return;
      if (isStillIt()) choose(store, customer, pick);
      else showToast({ text: retriedText, isOk: true });
    },
    {
      text: `No se pudo guardar «${fields.name}»`,
      retriedText,
    },
  );
};
