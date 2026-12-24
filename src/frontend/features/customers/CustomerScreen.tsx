// CU-14 RF-CC-01 RF-CC-02 RF-CC-03 RF-CC-04 RF-CC-05 RF-CC-06 RF-VE-03 RNF-08
import type { JSX } from "preact";
import { useRoute } from "preact-iso";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Empty, useScreenTitle, useViewport } from "@modules/ui-kit/client/ui/index";
import { getCustomerData } from "./api";
import { accountActions } from "./accountActions";
import { AccountContext, type AccountStore } from "./AccountContext";
import { AccountHeadActions } from "./components/AccountHeadActions";
import { AccountLayers } from "./components/AccountLayers";
import { CustomerDesktop } from "./components/CustomerDesktop";
import { CustomerPhone } from "./components/CustomerPhone";
import { createAccount } from "./createAccount";

const loadAccount = async (id: string): Promise<AccountStore | null> => {
  const data = await getCustomerData(id);
  const store = data && createAccount(data);
  return store && { ...store, ...accountActions(store) };
};

// undefined while it loads; null when there is no such customer. Before the paint: inside the View
// Transition that brings the screen, the customer and its title are in before the transition captures
// it, so the name can fly into the title.
const useAccountStore = (): AccountStore | null | undefined => {
  const id = useRoute().params["id"] ?? "";
  return useLoaded(() => loadAccount(id), [id], { isBeforePaint: true });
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
  const account = useAccountStore();
  if (account === undefined) return null;
  if (account === null) return <Empty icon="users" title="No encontramos ese cliente" />;
  return <Loaded account={account} />;
};
