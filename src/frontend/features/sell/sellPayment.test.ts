// The customer, the invoice and the payment method of the sale (CU-09 step 4, RF-VE-03, RF-VE-04): the invoice
// follows the customer; the account needs a customer who can use it.
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { afterEach, describe, expect, it } from "vitest";
import { customers } from "@domain/mocks/customers";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { Customer } from "@shared/sell/types";
import { loadedSell } from "./sellTestStore";

const [withAccount, noAccount] = customers as [Customer, Customer, Customer];

afterEach(() => {
  toastList.value = [];
});

describe("customer, invoice and payment", () => {
  it("RF-VE-03: the invoice follows the customer, and can be changed", async () => {
    const store = await loadedSell();
    store.setCustomer(withAccount);
    expect(store.invoice.value).toBe("A");
    store.setInvoice("B");
    expect(store.invoice.value).toBe("B");
    store.setCustomer(null);
    expect(store.invoice.value).toBe("B");
  });

  it("RF-VE-04: on account, without a customer the seller picks one first", async () => {
    const store = await loadedSell();
    store.choosePayment("account");
    expect(store.customerPick.value).toBe("account");
    expect(store.paymentId.value).toBe("cash");
  });

  it("RF-VE-04: a customer who cannot use the account is told so", async () => {
    const store = await loadedSell();
    store.setCustomer(noAccount);
    store.choosePayment("account");
    expect(lastToast()?.text).toBe("«Metalúrgica Sur SRL» no puede llevar a cuenta");
    expect(store.paymentId.value).toBe("cash");
  });

  it("RF-VE-04: one who can, buys on account; changing to one who cannot drops it", async () => {
    const store = await loadedSell();
    store.setCustomer(withAccount);
    store.choosePayment("account");
    expect(store.paymentId.value).toBe("account");
    store.setCustomer(noAccount);
    expect(store.paymentId.value).toBe("cash");
  });
});
