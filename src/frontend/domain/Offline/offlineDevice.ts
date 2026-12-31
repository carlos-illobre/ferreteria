// ADR-0060 §2, §3 (RF-SC-04, RF-SC-10, RF-SC-21): what this device keeps to open without the server, and forgets when the person
// leaves. Nothing while the function is off. Failing to keep it never stops what the person does: they only cannot go on
// in a cut.
import { signal } from "@preact/signals";
import type { SignedInAccount } from "@shared/login/types";
import type { SellScreenData } from "@shared/sell/types";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { copyOf, offlineCopyVersion, type OfflineCopy } from "./offlineCopy";
import { offlineKeyValue } from "./offlineNames";
import { hasOffline } from "./hasOffline";
import { offlineKit } from "./offlineKit";
import { offlineRequests } from "./offlineRequests";
import { offlineSwitch } from "./offlineSwitch";
import type { OfflineKit } from "./openKit";
import { serverContact } from "./serverContact";

const isCopy = (value: unknown): value is OfflineCopy =>
  (value as Partial<OfflineCopy> | undefined)?.version === offlineCopyVersion;

const read = async (): Promise<OfflineCopy | null> => {
  const value = await (await offlineKit()).copy.read();
  return isCopy(value) ? value : null;
};

const never = (): null => null;
// What a page that leaves waits for this at most.
const longestMs = 3000;

// Whether this device has what it needs to go on without the server.
const isReady = signal(false);

// Asked for once it keeps something worth it: the browser does not delete it to make room (ADR-0060 §2).
const protect = (): void => void globalThis.navigator?.storage?.persist?.().catch(never);

// How many times the person left: what was being kept for them then is not kept.
let leavings = 0;
let last: Promise<unknown> = Promise.resolve();
// What writes goes one at a time, so what is forgotten stays forgotten.
const inTurn = (write: (kit: OfflineKit) => Promise<void>): Promise<void> => {
  const now = last.then(async () => write(await offlineKit()));
  last = now.catch(never);
  return now;
};
const inTurnOf = (who: number, write: (kit: OfflineKit) => Promise<void>): Promise<void> =>
  inTurn(async (opened) => (who === leavings ? write(opened) : undefined));

// The key is of one sign-in: another one, in this same tab, asks for its own.
const keep = async (account: SignedInAccount): Promise<void> => {
  const who = leavings;
  const before = await read();
  isReady.value = before?.account.sessionRef === account.sessionRef;
  if (!isReady.peek()) {
    const key = await offlineRequests.key();
    await inTurnOf(who, ({ keeper }) => keeper.keep(key));
  }
  const sell = await offlineRequests.sell();
  await inTurnOf(who, async ({ copy }) => {
    await copy.keep(copyOf(account, sell));
    isReady.value = true;
  });
  protect();
};

const keepSell = async (sell: SellScreenData): Promise<void> => {
  const who = leavings;
  const before = await read();
  if (before) await inTurnOf(who, ({ copy }) => copy.keep(copyOf(before.account, sell)));
};

const isSeller = ({ permissions }: SignedInAccount): boolean => permissions.includes("sell.charge");

// Its half of the key at once, whatever happens with this page next.
const forget = async (): Promise<void> => {
  leavings += 1;
  sessionValue.write(offlineKeyValue, null);
  isReady.value = false;
  await inTurn(async ({ keeper, seen }) => {
    seen.forget();
    await keeper.forget();
    // Without the key only how many wait is known, and Ingreso says it (RF-SC-34), also if it had asked before this.
    void seen.refresh();
  });
};

const opened = async (): Promise<OfflineCopy | null> => {
  const copy = await read();
  isReady.value = copy !== null;
  return copy;
};

// RF-SC-03: switched off, only the copy goes: what waits is still sent, and seen.
const switchOff = async (): Promise<void> => {
  isReady.value = false;
  await inTurn(({ copy }) => copy.forget());
};

export const offlineDevice = {
  isReady,
  // Once the server said who is in; again whenever that changes, or whether the function is on. Whoever may not sell keeps
  // nothing, nor what it had.
  keep: async (account: SignedInAccount): Promise<void> => {
    if (!hasOffline()) return;
    const wasOn = offlineSwitch.isOn();
    offlineSwitch.keep(account.offline);
    if (account.offline.isOn) await (isSeller(account) ? keep(account) : forget()).catch(never);
    else if (wasOn) await switchOff().catch(never);
  },
  // Vender loaded: its prices' settings of now.
  keepSell: async (sell: SellScreenData): Promise<void> => {
    if (offlineSwitch.isOn()) await keepSell(sell).catch(never);
  },
  // The one way to it, for who is in and for Vender. null: nobody can be known without the server, nor for longer than the
  // limit since its last answer (RF-SC-11): a tab put back days later, or that does not know since when, opens nothing.
  read: async (): Promise<OfflineCopy | null> =>
    offlineSwitch.isOn() && !serverContact.isTooLong(offlineSwitch.hours()) ? opened().catch(never) : null,
  // Whether this tab still has its key: another sign-in in this browser leaves the others without theirs.
  check: async (): Promise<void> => {
    if (offlineSwitch.isOn()) await inTurn(async () => void (await opened())).catch(never);
  },
  // Also with the function off: what it kept before goes.
  forget: async (): Promise<void> => {
    if (hasOffline()) await forget().catch(never);
  },
  // Once what was being written, or forgotten, ended: a page that goes away would cut it. It never takes long, nor fails.
  settled: (): Promise<unknown> =>
    Promise.race([last, new Promise((resolve) => setTimeout(resolve, longestMs))]),
};
