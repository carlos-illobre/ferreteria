// CU-14 RF-CC-01 RF-CC-02 RF-CC-03 RF-CC-04 RF-CC-05 RF-CC-06 RF-VE-03 RNF-08
import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { useRoute } from "preact-iso";
import { Empty, useScreenTitle, useViewport } from "@lib/ui/index";
import { getCustomerData } from "./api";
import { accountActions } from "./accountActions";
import { AccountContext, type AccountStore } from "./AccountContext";
import { AccountHeadActions } from "./components/AccountHeadActions";
import { AccountLayers } from "./components/AccountLayers";
import { CustomerDesktop } from "./components/CustomerDesktop";
import { CustomerPhone } from "./components/CustomerPhone";
import { createAccount } from "./createAccount";

// undefined while it loads; null when there is no such customer.
const useAccountState = (): AccountStore | null | undefined => {
  const id = useRoute().params["id"] ?? "";
  const [state, setState] = useState<AccountStore | null | undefined>(undefined);
  // A layout effect: inside the View Transition that brings the screen, the customer and its title are
  // in before the transition captures it, so the name can fly into the title.
  useLayoutEffect(() => {
    void getCustomerData(id).then((data) => {
      const store = data && createAccount(data);
      setState(store && { ...store, ...accountActions(store) });
    });
  }, [id]);
  return state;
};

const Loaded = ({ account }: { account: AccountStore }): JSX.Element => {
  useScreenTitle(account.account.value.customer.name);
  return (
    <AccountContext.Provider value={account}>
      <AccountHeadActions />
      {useViewport().isPhone.value ? <CustomerPhone /> : <CustomerDesktop />}
      <AccountLayers />
    </AccountContext.Provider>
  );
};

// Cliente: how much the customer owes at today's prices, and charge all or part of it.
export const CustomerScreen = (): JSX.Element | null => {
  const account = useAccountState();
  if (account === undefined) return null;
  if (account === null) return <Empty icon="users" title="No encontramos ese cliente" />;
  return <Loaded account={account} />;
};
