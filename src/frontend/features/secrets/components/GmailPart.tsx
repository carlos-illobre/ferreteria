// CU-28 RF-CR-04: the business Gmail, one more row of Claves de servicios, with its own data and its windows.
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { getMail } from "../api";
import { closeOnLeave } from "../closeOnLeave";
import { createGmail } from "../createGmail";
import { gmailActions } from "../gmailActions";
import { GmailContext, type GmailStore } from "../GmailContext";
import { gmailReturn } from "../gmailReturn";
import { useGmail } from "../useGmail";
import { DisconnectGmailDialog } from "./DisconnectGmailDialog";
import { GmailClientDialog } from "./GmailClientDialog";
import { GmailRow } from "./GmailRow";
import { MailPreviewDialog } from "./MailPreviewDialog";

const Windows = (): JSX.Element | null => {
  const store = useGmail();
  useEffect(() => closeOnLeave(window, store.close), []);
  if (store.open.value === "client") return <GmailClientDialog />;
  if (store.open.value === "disconnect") return <DisconnectGmailDialog />;
  return store.open.value === "preview" ? <MailPreviewDialog /> : null;
};

export interface GmailPartProps {
  // Something changed that everyone who sees the keys is told of.
  onChanged: () => void;
}

export const GmailPart = ({ onChanged }: GmailPartProps): JSX.Element | null => {
  const store = useLoaded(async (): Promise<GmailStore> => {
    const data = await getMail();
    const gmail = createGmail(data, gmailReturn(data.connection));
    return { ...gmail, ...gmailActions(gmail, onChanged) };
  });
  if (!store) return null;
  return (
    <GmailContext.Provider value={store}>
      <GmailRow />
      <Windows />
    </GmailContext.Provider>
  );
};
