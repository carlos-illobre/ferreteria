// CU-01: who is signed in, for the frame (its name, email and initials). It comes from the server when the app
// starts; without a session (never signed in, the computer's Chrome was closed, the phone's new day, RF-US-09)
// the app opens Ingreso, at the site's address; an account taken away (RF-US-31) forgets what the device kept first;
// another account, or fewer permissions, forget what the one before kept (followAccount).
// Never personal data in the code (docs/ux/lineamientos.md): the user
// comes from the server, with what they may do (ADR-0047 §4), asked again whenever it changes (RF-US-24).
import { signal } from "@preact/signals";
import { isTopPage } from "@lib/frame/isTopPage";
import { dropUnsaved } from "@modules/ui-kit/client/ui/Toast/sendUnsaved";
import { myPermissions } from "@domain/Access/myPermissions";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { listenAccountRemoved, listenPermissionsChanged } from "@features/login/api";
import { leftSession } from "@features/login/leftSession";
import { openFresh } from "@features/login/openFresh";
import type { Account, SignedInAccount } from "@shared/login/types";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { accountInCut, type Asked } from "./accountInCut";
import { accountNow, endSession } from "./accountNow";
import { collectOwn } from "./collectOwn";
import { findScreen } from "./findScreen";
import { followAccount } from "./followAccount";
import { forgetEnded } from "./forgetEnded";
import { goHome } from "./goHome";
import { isOut } from "./isOut";
import type { UnsavedAct, UnsavedItem } from "./leaving";
import { menuCounts } from "./menuCounts";
import { createRemovedAccount } from "./removedAccount";
import { nextPage } from "./nextPage";
import { forgetWork } from "./personsWork";
import { signedOutElsewhere } from "./signedOutElsewhere";
import { startOffline } from "./startOffline";
import { tabsPending, within } from "./turns";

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

// A screen without a session (Ingreso, Privacidad: RF-US-13) stays where it is.
const toIngreso = (): void => {
  if (!findScreen(location.pathname)?.isFrameless) void openFresh(LOGIN);
};

// Nothing of theirs stays in sight, nor can be done, until the server says who is in (S11 NEW-19).
const showNobody = (): void => {
  user.value = { name: "", email: "", initials: "" };
  isSettled.value = false;
};

// Nobody is in on this page any more: whoever comes in next is asked for again. Answers once the device forgot everything.
const forgetPerson = (): Promise<void> => {
  dropUnsaved();
  showNobody();
  sessionRef = undefined;
  loading = null;
  hasLoaded = false;
  leavings += 1;
  return forgetWork();
};

// S4 UI-17: «Salir» in another tab of this browser closed this session too: this tab leaves as well (not the sample
// phone of the computer's Ingreso, the app in a frame), forgetting its own sale and drawing, which each tab keeps apart.
// What it had not saved was sent before, or the person chose to lose it (leaving.ts).
const leaveToo = async (): Promise<void> => {
  if (!isTopPage()) return;
  // A screen that needs no session stays, loaded again if somebody was in.
  const isAgain = hasLoaded && findScreen(location.pathname)?.isFrameless;
  // Loading the page would cut what is still being deleted (RF-SC-21).
  await within(forgetPerson());
  if (isAgain) void openFresh(location.pathname);
  else toIngreso();
};
const otherTabs = signedOutElsewhere(LOGIN, { leave: () => void leaveToo(), collect: collectOwn });

// S11 NEW-7: what is not saved, in every tab.
const collect = async (act?: UnsavedAct): Promise<UnsavedItem[]> => {
  const others = tabsPending().then((tabs) => (tabs.length > 0 ? otherTabs.ask(tabs, act) : []));
  return [...(await collectOwn(act)), ...(await others)];
};

const removed = createRemovedAccount({ forget: forgetPerson, toIngreso });
// One listener, however many times the session loads.
const onRemoved = (): void => void removed.leave();

// Whether they are in on this page.
const signedIn = async (signedInAccount: SignedInAccount): Promise<boolean> => {
  const before = { email: user.value.email, permissions: myPermissions.value };
  if (followAccount(before, signedInAccount) && (await nextPage.giveWay(showNobody))) return false;
  user.value = signedInAccount.account;
  myPermissions.value = new Set(signedInAccount.permissions);
  // S6 UI-2: from now on, what this tab kept comes back only if it is this account's (personValue).
  whoIsIn.value = accountMark(signedInAccount.account.email);
  sessionRef = signedInAccount.sessionRef;
  return true;
};

// Whoever is in now, unless the person left since (S11 NEW-6).
const enter = async (asked: Asked, before: number): Asked => {
  const account = await asked;
  return account && before === leavings && (await signedIn(account)) ? account : null;
};

// RF-US-24: the menu, the actions and the screen redraw with what the person may do now; the menu's numbers too.
// What they may no longer see goes, from the device and from the screen (followAccount).
// Hidden, the page has no event channel (ADR-0030 §1): back in sight, it asks once for what it may have missed.
const reload = async (): Promise<void> => {
  try {
    const account = await enter(accountNow(), leavings);
    if (!account) return;
    isSettled.value = true;
    void offlineDevice.keep(account);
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

// RF-SC-10: without the server, whoever its copy says goes on; it is asked again as after any load that failed.
const openInCut = async (error: unknown, before: number): Promise<void> => {
  if (!(await enter(accountInCut(error), before))) return;
  void startOffline();
  goHome();
};

const load = (): Promise<void> => {
  // The same listener is added only once, however many times the session loads.
  document.addEventListener("visibilitychange", onVisible);
  addEventListener("online", again);
  leftSession.fromGoogle(location.search);
  const before = leavings;
  loading = (async () => {
    try {
      const account = await enter(accountNow(), before);
      if (!account) return;
      hasLoaded = true;
      void offlineDevice.keep(account).then(startOffline);
      removed.signedIn();
      listenAccountRemoved(onRemoved);
      listenPermissionsChanged(onPermissionsChanged);
      goHome();
    } catch (error) {
      if (before !== leavings) return;
      loading = null;
      forgetEnded(error);
      if (isOut(error)) toIngreso();
      await openInCut(error, before);
    }
    isSettled.value = true;
  })();
  return loading;
};

// RF-US-07: someone who signed in on this page (Ingreso: the phone's fingerprint, the computer's code) has no account
// loaded yet when the first screen opens.
const ensureLoaded = (): void => {
  if (loading) return;
  // Nor does anything show until the server says who (S11 NEW-19): the page may have opened with nobody in.
  isSettled.value = false;
  void load();
};

// «Salir»: the session ends on the server too; without connection, the screen leaves all the same and the session is
// closed as soon as there is one (accountNow). RNF-29: what the user left in the browser (the sale in progress, the catalog
// with its costs) goes with it. ADR-0027 §3: what was not saved went first (leaving.ts), or the person chose to lose it:
// nothing of it is left to go in the name of whoever comes in next (S3 PAN-1, S11 NEW-13).
const signOut = (): void => {
  // Before the other tabs hear it: none goes back in while the server closes it (S11 NEW-4).
  void endSession(sessionRef);
  otherTabs.tell();
  // S6 UI-4: nothing more is kept for the person while the screen is still up for a moment.
  void forgetPerson();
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
  collect,
  signOut,
  leaveRemoved: removed.leave,
  // S11 NEW-13: whose is what is done on this page; undefined once they left, null until it is known.
  whoActs: (): string | null | undefined => whoIsIn.peek() ?? (leavings > 0 ? undefined : null),
};
