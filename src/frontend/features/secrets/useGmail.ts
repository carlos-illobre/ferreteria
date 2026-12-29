// CU-28: every piece of the business Gmail reads the same store.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { GmailContext, type GmailStore } from "./GmailContext";

export const useGmail = (): GmailStore => useStore(GmailContext);
