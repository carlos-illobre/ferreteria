// CU-09 RF-VE-04 RF-CC-01: a new customer without leaving the sale: saved as in Clientes, it stays chosen in the sale it was
// loaded for. Saved later, with «Reintentar», the sale may be another one: it is only there to be chosen.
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
  const hadLines = store.lines.value.length > 0;
  // Charged meanwhile, or with somebody else chosen, it is another sale.
  const isStillIt = (): boolean =>
    store.customer.value === before && !store.isCharging.value && store.lines.value.length > 0 === hadLines;
  let isFirst = true;
  await saveOrRetry(
    async (key) => {
      const isNow = isFirst;
      isFirst = false;
      const customer = customerOf(await saveCustomer(fields, key));
      store.data.customers = [customer, ...store.data.customers];
      if (isNow && isStillIt()) choose(store, customer, pick);
    },
    {
      text: `No se pudo guardar «${fields.name}»`,
      retriedText: `Se cargó «${fields.name}»: ya se puede elegir`,
    },
  );
};
