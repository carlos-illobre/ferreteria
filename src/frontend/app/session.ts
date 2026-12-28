// CU-01: who is signed in, for the frame (its name, email and initials). It comes from the server when the app
// starts; without a session (never signed in, the computer's Chrome was closed, the phone's new day, RF-US-09)
// the app opens Ingreso, at the site's address; an account taken away (RF-US-31) forgets what the device kept first;
// another account, or fewer permissions, forget what the one before kept (followAccount).
// Never personal data in the code (docs/ux/lineamientos.md): the user
// comes from the server, with what they may do (ADR-0047 §4), asked again whenever it changes (RF-US-24).
import { signal } from "@preact/signals";
import { isTopPage } from "@lib/frame/isTopPage";
import { HttpError } from "@lib/http/HttpError";
import { dropWaiting } from "@modules/ui-kit/client/ui/Toast/dropWaiting";
import { useViewport } from "@modules/ui-kit/client/ui/useViewport/useViewport";
import { myPermissions } from "@domain/Access/myPermissions";
import { canDo } from "@domain/Access/canDo";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { isSessionSimulated, listenAccountRemoved, listenPermissionsChanged } from "@features/login/api";
import { leftSession } from "@features/login/leftSession";
import { googleResult } from "@modules/signin/shared/googleResult";
import type { Account, SignedInAccount } from "@shared/login/types";
import { accountNow, endSession } from "./accountNow";
import { findScreen } from "./findScreen";
import { followAccount } from "./followAccount";
import { homeScreen } from "./homeScreen";
import { keptPosts } from "./keptPosts";
import { menuCounts } from "./menuCounts";
import { routePath } from "./routePath";
import { screens } from "./screens";
import { forgetWork, keepUnsaved, sendKept } from "./personsWork";
import { signedOutElsewhere } from "./signedOutElsewhere";
import { within } from "./turns";

const user = signal<Account["account"]>({ name: "", email: "", initials: "" });
// Whether the first answer about the account came (or could not come): until then the frame draws no screen, so no
// action shows for a moment and no request goes before the server says what the person may do.
const isSettled = signal(false);
// Its session, by name; undefined until the server says who is in.
let sessionRef: string | null | undefined;
// Each «Salir» on this page: an answer asked for before it is of nobody (S11 NEW-6).
let leavings = 0;
let loading: Promise<void> | null = null;
let hasLoaded = false;
const LOGIN = import.meta.env.BASE_URL;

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

// Nobody is in on this page any more: whoever comes in next is asked for again.
const forgetPerson = (): void => {
  void forgetWork();
  sessionRef = undefined;
  loading = null;
  hasLoaded = false;
  leavings += 1;
};

// S4 UI-17: «Salir» in another tab of this browser closed this session too: this tab leaves as well (not the sample
// phone of the computer's Ingreso, the app in a frame), forgetting its own sale and drawing, which each tab keeps apart.
// What it had told the person was done goes first, while the session is theirs: the tab where they left waits for it
// (S11 NEW-7); meanwhile this one shows nothing.
const leaveToo = async (): Promise<void> => {
  if (!isTopPage()) return;
  const sent = keepUnsaved();
  forgetPerson();
  user.value = { name: "", email: "", initials: "" };
  isSettled.value = false;
  await within(sent);
  toIngreso();
};
const otherTabs = signedOutElsewhere(LOGIN, () => void leaveToo());

// RF-US-07: the computer's Ingreso with a session goes on to the first screen, replacing the address. Not back from
// Google (?google=), which goes in by itself; not on the phone, whose Ingreso is where a signed-in phone reads the
// computer's code (RF-US-02); not with sample data, always signed in, or Ingreso could not be seen.
const goesOn = (): boolean =>
  findScreen(location.pathname)?.id === "login" &&
  !new URLSearchParams(location.search).has("google") &&
  !useViewport().isPhone.value &&
  !isSessionSimulated;

// RF-US-07 RF-US-23: entering at Vender without «Vender» goes on to the first screen the person may open; without
// any, Vender's place shows «Todavía no tenés permisos.» (app/lackingOf.ts).
const entersElsewhere = (): boolean => findScreen(location.pathname)?.id === "sell" && !canDo("sell.charge");

const goHome = (): void => {
  if (!goesOn() && !entersElsewhere()) return;
  const home = screens.find(({ id }) => id === (homeScreen() ?? "sell"));
  if (!home || findScreen(location.pathname) === home) return;
  history.replaceState(null, "", routePath(home.path));
  // The router follows the address on popstate (preact-iso): the screen opens without loading the page again.
  dispatchEvent(new PopStateEvent("popstate"));
};

// RF-US-31: the account was taken away (Administración): the device forgets what «Salir» would take (RNF-29), all
// of it before leaving, and opens Ingreso. It may hear it from a request and from the event channel at once.
const leaveRemoved = async (): Promise<void> => {
  dropWaiting();
  if (whoIsIn.value !== null) keptPosts.forgetAll(whoIsIn.value);
  await forgetWork();
  if (isTopPage()) toIngreso();
};
// One listener, however many times the session loads.
const onRemoved = (): void => void leaveRemoved();

const signedIn = (signedInAccount: SignedInAccount): void => {
  followAccount({ email: user.value.email, permissions: myPermissions.value }, signedInAccount);
  user.value = signedInAccount.account;
  myPermissions.value = new Set(signedInAccount.permissions);
  // S6 UI-2: from now on, what this tab kept comes back only if it is this account's (personValue).
  whoIsIn.value = accountMark(signedInAccount.account.email);
  sessionRef = signedInAccount.sessionRef;
};

// RF-US-24: the menu, the actions and the screen redraw with what the person may do now; the menu's numbers too.
// What they may no longer see goes, from the device and from the screen (followAccount).
// Hidden, the page has no event channel (ADR-0030 §1): back in sight, it asks once for what it may have missed.
const reload = async (): Promise<void> => {
  const before = leavings;
  try {
    const account = await accountNow();
    if (before !== leavings) return;
    signedIn(account);
    await menuCounts.load();
  } catch {
    // Without an answer the screen keeps what it had; the server refuses what it must anyway.
  }
};
const onPermissionsChanged = (): void => void reload();

// S7 UI-1: a first load that failed is tried again when the connection comes back and when the page is in sight
// again; one that went well asks again for what it may have missed.
const again = (): void => {
  if (hasLoaded) void reload();
  else if (!loading) void load();
};
const onVisible = (): void => {
  if (document.visibilityState === "visible") again();
};

const load = (): Promise<void> => {
  // The same listener is added only once, however many times the session loads.
  document.addEventListener("visibilitychange", onVisible);
  addEventListener("online", again);
  // Back from Google: whatever session this browser has now is a new one.
  if (googleResult(Object.fromEntries(new URLSearchParams(location.search))) === "in") leftSession.comeBack();
  const before = leavings;
  loading = (async () => {
    try {
      const account = await accountNow();
      if (before !== leavings) return;
      signedIn(account);
      hasLoaded = true;
      void sendKept(accountMark(account.account.email));
      listenAccountRemoved(onRemoved);
      listenPermissionsChanged(onPermissionsChanged);
      goHome();
    } catch (error) {
      if (before !== leavings) return;
      loading = null;
      if (isOut(error)) toIngreso();
    }
    isSettled.value = true;
  })();
  return loading;
};

// RF-US-07: someone who signed in on this page (Ingreso: the phone's fingerprint, the computer's code) has no account
// loaded yet when the first screen opens.
const ensureLoaded = (): void => {
  if (!loading) void load();
};

// «Salir»: the session ends on the server too; without connection, the screen leaves all the same and the session is
// closed as soon as there is one (accountNow). RNF-29: what
// the user left in the browser (the sale in progress, the catalog with its costs) goes with it; so does every save
// left to retry, which would go in the name of whoever comes in next (S3 PAN-1). ADR-0027 §3: what still waits for
// its «Deshacer» was already done for the person: it goes first, while the session is theirs. If it fails, its
// notice stays with «Reintentar», for this person only: another account drops it (followAccount; RF-US-10), and it is
// kept for when they come back (S11 NEW-7).
const signOut = (): void => {
  // Before the other tabs hear it: none goes back in while the server closes it (S11 NEW-4).
  void endSession({ ref: sessionRef, who: whoIsIn.peek(), sent: keepUnsaved() });
  otherTabs.tell();
  // S6 UI-4: nothing more is kept for the person while the screen is still up for a moment.
  forgetPerson();
};

export const session = {
  // Read in a render, it redraws once the user arrives.
  get user(): Account["account"] {
    return user.value;
  },
  // Read in a render, it redraws once the first answer about the account came.
  get isSettled(): boolean {
    return isSettled.value;
  },
  load,
  ensureLoaded,
  signOut,
  leaveRemoved,
};
