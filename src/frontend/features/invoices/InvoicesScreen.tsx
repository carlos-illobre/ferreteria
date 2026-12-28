// CU-15 RF-CO-04 RF-RE-03 RNF-06
import type { JSX } from "preact";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { HeadActions, useStoredView, useViewport } from "@modules/ui-kit/client/ui/index";
import { getInvoicesData } from "./api";
import { AddInvoice } from "./components/AddInvoice";
import { InvoiceDetail } from "./components/InvoiceDetail";
import { InvoicesDesktop } from "./components/InvoicesDesktop";
import { InvoicesPhone } from "./components/InvoicesPhone";
import { createInvoices } from "./createInvoices";
import { invoicesActions } from "./invoicesActions";
import { InvoicesContext, type InvoicesStore } from "./InvoicesContext";

const loadInvoices = async (): Promise<InvoicesStore> => {
  const store = createInvoices(await getInvoicesData());
  return { ...store, ...invoicesActions(store) };
};

// Facturas: the supplier invoices to pay, overdue and paid; mark them paid and photograph new ones.
export const InvoicesScreen = (): JSX.Element | null => {
  const invoices = useLoaded(loadInvoices);
  const stored = useStoredView("invoices");
  const isPhone = useViewport().isPhone.value;
  if (!invoices) return null;
  return (
    <InvoicesContext.Provider value={invoices}>
      <HeadActions actions={[]} view={stored} viewShortcut="invoices.view" />
      {isPhone ? <InvoicesPhone view={stored.view} /> : <InvoicesDesktop view={stored.view} />}
      <InvoiceDetail />
      <AddInvoice />
    </InvoicesContext.Provider>
  );
};
