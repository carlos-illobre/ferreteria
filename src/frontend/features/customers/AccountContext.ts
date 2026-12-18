// CU-14
// A customer's account, for every piece of Cliente (read it with useAccount).
import { createContext } from "preact";
import type { AccountActions } from "./accountActions";
import type { Account } from "./createAccount";

export type AccountStore = Account & AccountActions;

export const AccountContext = createContext<AccountStore | null>(null);
