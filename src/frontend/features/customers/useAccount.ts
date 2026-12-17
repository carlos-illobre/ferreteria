// CU-14: the screen's store, read by any of its pieces.
import { useStore } from "@lib/store/useStore";
import { AccountContext, type AccountStore } from "./AccountContext";

export const useAccount = (): AccountStore => useStore(AccountContext);
