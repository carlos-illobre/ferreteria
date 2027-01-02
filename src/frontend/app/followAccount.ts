// RNF-29 RF-US-24 (ADR-0047 §3): what the device keeps and shows follows who is in and what they may do now. Another
// account (signing in over the screen, or on a device someone else used last) finds nothing of the one before: the
// catalog and the sale in progress go. A permission lost takes what needed it: the catalog (catalogReaders) and the
// sale («Vender»). A change of either opens the screen again, so it shows only what the server sends now. RF-US-29:
// a change of power waiting for a confirmation was the other account's: it is dropped, never made in the new one's
// name, and so is a save that failed (its «Reintentar» goes, S3 PAN-1) or one still waiting for its «Deshacer».
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { accountMark } from "@domain/KeptForPerson/accountMark";
import { dropFailures } from "@modules/ui-kit/client/ui/Toast/dropFailures";
import { dropWaiting } from "@modules/ui-kit/client/ui/Toast/dropWaiting";
import { canAny } from "@modules/access/shared/can";
import type { PermissionId } from "@modules/access/shared/types";
import { chargeAsk } from "@domain/ChargeAsk/chargeAsk";
import { catalogReader } from "@domain/DeviceCatalog/deviceCatalog";
import { forgetShortcuts } from "@domain/Shortcuts/myShortcuts";
import { forgetKeptDrawing } from "@features/processes/forgetKeptDrawing";
import { forgetKeptSale } from "@features/sell/keptSale";
import { catalogReaders } from "@shared/catalog/catalogReaders";
import type { SignedInAccount } from "@shared/login/types";
import { answerConfirm } from "./confirmAgain";
import { dropLost } from "./dropLost";
import { menuCounts } from "./menuCounts";
import { screenReload } from "./screenReload";

// Who was in last on this device, as a mark of their email: it outlives the session, so not the email itself.
const KEY = "ferrebress-last-account";

// Who the device had before this answer: the account on screen (empty before the first one) and its permissions
// (null before the first one).
export interface WhoWasIn {
  email: string;
  permissions: ReadonlySet<PermissionId> | null;
}

const wasOnScreen = (before: WhoWasIn, email: string): boolean =>
  before.email !== "" && before.email !== email;

// A device with no mark (never signed in, or from before the mark) keeps what it has.
const wasOnDevice = (email: string): boolean => {
  const last = localValue.read(KEY);
  localValue.write(KEY, accountMark(email));
  return last !== null && last !== accountMark(email);
};

const isSameSet = (one: ReadonlySet<PermissionId>, other: ReadonlySet<PermissionId>): boolean =>
  one.size === other.size && [...one].every((id) => other.has(id));

const changedOnScreen = (before: WhoWasIn, isOther: boolean, now: ReadonlySet<PermissionId>): boolean =>
  before.permissions !== null && (isOther || !isSameSet(before.permissions, now));

// What the one before left waiting: the sale in progress, a change of power to confirm, a save to retry and an
// operation still waiting for its «Deshacer» (dropped unsent, never sent in the new one's name).
const forgetOther = (): void => {
  forgetKeptSale();
  forgetKeptDrawing();
  forgetShortcuts();
  answerConfirm(false);
  dropFailures();
  dropWaiting();
};

// What the same account can no longer use: the sale without «Cobrar», the drawing without «Cambiar procesos», and
// what waits or failed on a screen it can no longer open (S5 UI-1).
const forgetLacking = (now: ReadonlySet<PermissionId>, before: ReadonlySet<PermissionId>): void => {
  if (!now.has("sell.charge")) forgetKeptSale();
  if (!now.has("processes.edit")) forgetKeptDrawing();
  dropLost(now, before);
};

// Answers whether another account came in over the screen of the one before.
export const followAccount = (before: WhoWasIn, signedIn: SignedInAccount): boolean => {
  const { account, permissions } = signedIn;
  chargeAsk.keep(signedIn);
  const isOver = wasOnScreen(before, account.email);
  const isOther = wasOnDevice(account.email) || isOver;
  const now = new Set(permissions);
  if (isOther) forgetOther();
  else forgetLacking(now, before.permissions ?? now);
  void catalogReader(canAny(now, catalogReaders), isOther);
  if (!changedOnScreen(before, isOther, now)) return isOver;
  // S5 UI-5: the menu's numbers start again, before asking: none of what the person may no longer see.
  menuCounts.forget();
  screenReload.value += 1;
  return isOver;
};
