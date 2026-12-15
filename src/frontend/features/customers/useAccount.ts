import { useStore } from "@lib/store/useStore";
import { AccountContext, type AccountStore } from "./AccountContext";

export const useAccount = (): AccountStore => useStore(AccountContext);
