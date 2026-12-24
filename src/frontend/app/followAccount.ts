// RNF-29 RF-US-24 (ADR-0047 §3): what the device keeps and shows follows who is in and what they may do now. Another
// account (signing in over the screen, or on a device someone else used last) finds nothing of the one before: the
// catalog and the sale in progress go. A permission lost takes what needed it: the catalog (catalogReaders) and the
// sale («Vender»). A change of either opens the screen again, so it shows only what the server sends now. RF-US-29:
// a change of power waiting for a confirmation was the other account's: it is dropped, never made in the new one's
// name, and so is a save that failed (its «Reintentar» goes, S3 PAN-1) or one still waiting for its «Deshacer».
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { dropFailures } from "@modules/ui-kit/client/ui/Toast/dropFailures";
import { dropWaiting } from "@modules/ui-kit/client/ui/Toast/dropWaiting";
import { canAny } from "@modules/access/shared/can";
import type { PermissionId } from "@modules/access/shared/types";
import { catalogReader } from "@domain/DeviceCatalog/deviceCatalog";
import { forgetKeptDrawing } from "@features/processes/forgetKeptDrawing";
import { forgetKeptSale } from "@features/sell/keptSale";
import { catalogReaders } from "@shared/catalog/catalogReaders";
import type { SignedInAccount } from "@shared/login/types";
import { answerConfirm } from "./confirmAgain";
import { screenReload } from "./screenReload";

// Who was in last on this device, as a mark of their email: it outlives the session, so not the email itself.
const KEY = "ferrebress-last-account";

// FNV-1a: only to tell two accounts apart.
const markOf = (email: string): string => {
  let hash = 0x811c9dc5;
  for (const char of email) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return (hash >>> 0).toString(36);
};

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
  localValue.write(KEY, markOf(email));
  return last !== null && last !== markOf(email);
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
  answerConfirm(false);
  dropFailures();
  dropWaiting();
};

// What the same account can no longer use: the sale without «Cobrar», the drawing without «Cambiar procesos».
const forgetLacking = (now: ReadonlySet<PermissionId>): void => {
  if (!now.has("sell.charge")) forgetKeptSale();
  if (!now.has("processes.edit")) forgetKeptDrawing();
};

export const followAccount = (before: WhoWasIn, { account, permissions }: SignedInAccount): void => {
  const isOther = wasOnDevice(account.email) || wasOnScreen(before, account.email);
  const now = new Set(permissions);
  if (isOther) forgetOther();
  else forgetLacking(now);
  void catalogReader(canAny(now, catalogReaders), isOther);
  if (changedOnScreen(before, isOther, now)) screenReload.value += 1;
};
