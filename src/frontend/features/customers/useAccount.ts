import { useContext } from "preact/hooks";
import { AccountContext, type AccountStore } from "./AccountContext";

export const useAccount = (): AccountStore => useContext(AccountContext) as AccountStore;
