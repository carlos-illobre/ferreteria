// CU-01: who is signed in, for the frame (its name, email and initials). It comes from the server when the app
// starts; without a session (never signed in, the computer's Chrome was closed, the phone's new day, RF-US-09)
// the app opens Ingreso, at the site's address; an account taken away (RF-US-31) forgets what the device kept first.
// Never personal data in the code (docs/ux/lineamientos.md): the user
// comes from the server.
import { signal } from "@preact/signals";
import { isTopPage } from "@lib/frame/isTopPage";
import { HttpError } from "@lib/http/HttpError";
import { useViewport } from "@lib/ui/useViewport/useViewport";
import { forgetCatalog } from "@domain/DeviceCatalog/deviceCatalog";
import { deleteSession, getAccount, isSessionSimulated, listenAccountRemoved } from "@features/login/api";
import { forgetKeptSale } from "@features/sell/keptSale";
import type { Account } from "@shared/login/types";
import { findScreen } from "./findScreen";

const user = signal<Account["account"]>({ name: "", email: "", initials: "" });
const LOGIN = import.meta.env.BASE_URL;
const SELL = `${import.meta.env.BASE_URL}sell`;

// Out: no session. The sample phone of the computer's Ingreso is the app in a frame: it stays where it is. An account
// taken away leaves by itself (leaveRemoved), once the device forgot what it kept.
const isOut = (error: unknown): boolean =>
  error instanceof HttpError &&
  error.kind === "sessionExpired" &&
  error.code !== "account_removed" &&
  isTopPage();

// A screen without a session (Ingreso, Privacidad: RF-US-13) stays where it is.
const toIngreso = (): void => {
  if (!findScreen(location.pathname)?.isFrameless) location.replace(LOGIN);
};

// RF-US-07: the computer's Ingreso with a session goes on to Vender, replacing the address. Not back from Google
// (?google=), which goes in by itself; not on the phone, whose Ingreso is where a signed-in phone reads the
// computer's code (RF-US-02); not with sample data, always signed in, or Ingreso could not be seen.
const goesOn = (): boolean =>
  findScreen(location.pathname)?.id === "login" &&
  !new URLSearchParams(location.search).has("google") &&
  !useViewport().isPhone.value &&
  !isSessionSimulated;

const goOn = (): void => {
  if (!goesOn()) return;
  history.replaceState(null, "", SELL);
  // The router follows the address on popstate (preact-iso): Vender opens without loading the page again.
  dispatchEvent(new PopStateEvent("popstate"));
};

// RF-US-31: the account was taken away (Administración): the device forgets what «Salir» would take (RNF-29), all
// of it before leaving, and opens Ingreso. It may hear it from a request and from the event channel at once.
const leaveRemoved = async (): Promise<void> => {
  forgetKeptSale();
  await forgetCatalog();
  if (isTopPage()) toIngreso();
};
// One listener, however many times the session loads.
const onRemoved = (): void => void leaveRemoved();

const load = async (): Promise<void> => {
  try {
    user.value = (await getAccount()).account;
    listenAccountRemoved(onRemoved);
    goOn();
  } catch (error) {
    if (isOut(error)) toIngreso();
  }
};

// «Salir»: the session ends on the server too; without connection, the screen leaves all the same. RNF-29: what
// the user left in the browser (the sale in progress, the catalog with its costs) goes with it.
const signOut = (): void => {
  forgetKeptSale();
  void forgetCatalog();
  void deleteSession().catch(() => undefined);
};

export const session = {
  // Read in a render, it redraws once the user arrives.
  get user(): Account["account"] {
    return user.value;
  },
  load,
  signOut,
  leaveRemoved,
};
