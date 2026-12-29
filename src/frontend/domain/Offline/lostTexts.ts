// RF-SC-25, RF-SC-36: how the sales that will never go in are told, by why.
import type { DiscardWhy } from "@shared/offline/types";
import { closedAccountTexts } from "./closedAccountTexts";
import type { TakeOutTexts } from "./takeOutTexts";
import { unreadableTexts } from "./unreadableTexts";

export const lostTexts: Record<DiscardWhy, (count: number) => TakeOutTexts> = {
  unreadable: unreadableTexts,
  closedAccount: closedAccountTexts,
};
