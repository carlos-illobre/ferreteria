// ADR-0060 §2, §3 (RF-SC-04, RF-SC-10, RF-SC-21): what this device keeps to open without the server, and forgets when the person
// leaves. Nothing while the function is off. Failing to keep it never stops what the person does: they only cannot go on
// in a cut.
import type { SignedInAccount } from "@shared/login/types";
import type { SellScreenData } from "@shared/sell/types";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { copyOf, offlineCopyVersion, type OfflineCopy } from "./offlineCopy";
import { offlineHours } from "./offlineHours";
import { offlineKeyValue } from "./offlineNames";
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
  if (before?.account.sessionRef !== account.sessionRef) {
    const key = await offlineRequests.key();
    await inTurnOf(who, ({ keeper }) => keeper.keep(key));
  }
  const sell = await offlineRequests.sell();
  await inTurnOf(who, ({ copy }) => copy.keep(copyOf(account, sell)));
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
  await inTurn(({ keeper }) => keeper.forget());
};

export const offlineDevice = {
  // Once the server said who is in; again whenever that changes. Whoever may not sell keeps nothing, nor what it had.
  keep: async (account: SignedInAccount): Promise<void> => {
    if (offlineSwitch.isOn()) await (isSeller(account) ? keep(account) : forget()).catch(never);
  },
  // Vender loaded: its prices' settings of now.
  keepSell: async (sell: SellScreenData): Promise<void> => {
    if (offlineSwitch.isOn()) await keepSell(sell).catch(never);
  },
  // The one way to it, for who is in and for Vender. null: nobody can be known without the server, nor for longer than the
  // limit since its last answer (RF-SC-11): a tab put back days later, or that does not know since when, opens nothing.
  read: async (): Promise<OfflineCopy | null> =>
    offlineSwitch.isOn() && !serverContact.isTooLong(offlineHours) ? read().catch(never) : null,
  // Also with the function off: what it kept before goes.
  forget: async (): Promise<void> => {
    if (import.meta.env.VITE_OFFLINE === "1") await forget().catch(never);
  },
  // Once what was being written, or forgotten, ended: a page that goes away would cut it. It never takes long, nor fails.
  settled: (): Promise<unknown> =>
    Promise.race([last, new Promise((resolve) => setTimeout(resolve, longestMs))]),
};
