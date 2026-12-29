// CU-28: the store of the business Gmail shared by its row and its windows (read it with useGmail).
import { createContext } from "preact";
import type { Gmail } from "./createGmail";
import type { GmailActions } from "./gmailActions";

export type GmailStore = Gmail & GmailActions;

export const GmailContext = createContext<GmailStore | null>(null);
