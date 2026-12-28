// RF-GE-05 RF-VE-01 RNF-29 (S11 NEW-7): what the person was told was done (a sale charged) and the server does not have yet
// is never lost because they leave: it is kept on the device before anything is sent, with whose it is (accountMark), and
// forgotten once saved. It goes, with its same Idempotency-Key, while their session is still open, or when that same
// account comes back on this device; until then its notice stays with «Reintentar». Another account neither sends it nor
// hears of it.
import { firstTries, type FirstTry } from "@lib/http/firstTries";
import { http } from "@lib/http/http";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { unsaved } from "@modules/ui-kit/client/ui/Toast/unsaved";
import type { Unsaved } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { securityLimits } from "@shared/security/securityLimits";
import { inTurn } from "./turns";

const KEY = "ferrebress-unsent|";

interface Kept extends FirstTry, Unsaved {
  who: string;
}

// One value each: two tabs keep theirs without stepping on each other. One that another tab forgot meanwhile reads null.
const keptOf = (who: string): Kept[] =>
  localValue
    .keysOf(KEY)
    .map((key) => JSON.parse(String(localValue.read(key))) as Kept | null)
    .filter((kept): kept is Kept => kept?.who === who)
    .sort((one, other) => one.at.localeCompare(other.at));

const forget = (key: string): void => localValue.write(KEY + key, null);

// Everything of this tab not saved yet. An action that sends a file, or one that waits for another's answer, has nothing
// to keep: it only goes from this page.
const keep = (who: string): void => {
  for (const one of unsaved()) {
    const first = firstTries.sentWith(one.key);
    if (first) localValue.write(KEY + one.key, JSON.stringify({ ...first, ...one, who }));
  }
};

const hasNotice = (key: string): boolean => toastList.value.some(({ failure }) => failure?.key === key);

const dropNotice = (key: string): void => {
  toastList.value = toastList.value.filter(({ failure }) => failure?.key !== key);
};

// As long as the server knows a key it already did (app/requestGuard.ts), less a day. After that it does not go by itself:
// it could be done twice; whoever comes back sees its notice and decides.
const BY_ITSELF_MS = (securityLimits.deviceTimeDaysBefore - 1) * 24 * 60 * 60 * 1000;
const isRecent = ({ at }: Kept): boolean => Date.now() - Date.parse(at) < BY_ITSELF_MS;

const isSent = (kept: Kept): Promise<boolean> =>
  http.postAgain(kept.key, kept).then(
    () => true,
    () => false,
  );

const say = (kept: Kept): void => {
  const { key, failedText, savedText } = kept;
  if (!hasNotice(key))
    showFailure({ key, text: failedText, retriedText: savedText, onRetry: () => isSent(kept) });
};

// One tab at a time, each reading what the one before left.
const send = (who: string): Promise<void> =>
  inTurn("kept", async () => {
    for (const kept of keptOf(who).filter(isRecent)) {
      if (!(await isSent(kept))) continue;
      dropNotice(kept.key);
      showToast({ text: kept.savedText, isOk: true });
    }
  });

export const keptPosts = {
  keep,
  // Sends what that account has here; what could not go stays.
  send,
  // Their notices, with «Reintentar», the ones not on screen yet.
  say: (who: string): void => keptOf(who).forEach(say),
  forget,
  // The account was taken away (RF-US-31): nobody can send it any more.
  forgetAll: (who: string): void => keptOf(who).forEach(({ key }) => forget(key)),
};
