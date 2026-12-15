// CU-15 RF-CO-04 RF-RE-03 RNF-06
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { devCase } from "@lib/dev/devCase";
import { useStoredView, useViewport, type ViewChoice } from "@lib/ui/index";
import { getInvoicesData } from "./api";
import { AddInvoice } from "./components/AddInvoice";
import { InvoiceDetail } from "./components/InvoiceDetail";
import { InvoicesDesktop } from "./components/InvoicesDesktop";
import { InvoicesPhone } from "./components/InvoicesPhone";
import { InvoicesViewSwitch } from "./components/InvoicesViewSwitch";
import { createInvoices } from "./createInvoices";
import { invoicesActions } from "./invoicesActions";
import { InvoicesContext, type InvoicesStore } from "./InvoicesContext";

// ?view=board|list (development only): the mockup's «Vista» case.
const askedView = (): ViewChoice | undefined => {
  const asked = devCase("view");
  return asked === "board" || asked === "list" ? asked : undefined;
};

// Facturas: the supplier invoices to pay, overdue and paid; mark them paid and photograph new ones.
export const InvoicesScreen = (): JSX.Element | null => {
  const [invoices, setInvoices] = useState<InvoicesStore | null>(null);
  const stored = useStoredView("invoices", askedView());
  const isPhone = useViewport().isPhone.value;
  useEffect(() => {
    void getInvoicesData().then((data) => {
      const store = createInvoices(data);
      setInvoices({ ...store, ...invoicesActions(store) });
    });
  }, []);
  if (!invoices) return null;
  return (
    <InvoicesContext.Provider value={invoices}>
      <InvoicesViewSwitch {...stored} />
      {isPhone ? <InvoicesPhone view={stored.view} /> : <InvoicesDesktop view={stored.view} />}
      <InvoiceDetail />
      <AddInvoice />
    </InvoicesContext.Provider>
  );
};
