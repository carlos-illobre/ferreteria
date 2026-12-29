// What the device keeps and sends, and what the server answers (ADR-0060 §2, §5).

// An operation sealed on the device (AES-GCM). keyId and position travel in the open and are bound to the seal
// (boundTo), so an entry cannot be moved to another place nor passed off as another key's. Binary as base64url.
export interface SealedEntry {
  keyId: string;
  // 1, 2, 3… within its key: a hole says something was taken out.
  position: number;
  iv: string;
  sealed: string;
}

// When it was done: the server's time as the device worked it out (trueTime), whether it is sure of it, and what the
// device's own clock said.
export interface DoneAt {
  time: string;
  isSure: boolean;
  clock: string;
}

// One business operation, as the host declares it: never a raw request. The id is made on the device and is the one of
// what it creates, so another operation can name it before it was ever sent.
export interface Operation {
  id: string;
  kind: string;
  version: number;
  doneAt: DoneAt;
  data: unknown;
}

// recorded: done, now or before. review: kept on the server for someone to decide. Both let the device forget it.
// notNow: it stays on the device. unreadable: the seal does not open; it is set aside, never deleted by itself.
export type QueueResult = "recorded" | "review" | "notNow" | "unreadable";

// otherChecked, closedAccount: only for whoever may take out of the device what will never go in (Arrival.mayTakeOut): another
// person's that was looked at and waits for them, or whose account was taken away.
export type NotNowReason = "unknownKey" | "otherAccount" | "otherChecked" | "closedAccount" | "tooMany";

export interface QueueAnswer {
  result: QueueResult;
  reason?: NotNowReason;
  // What the host answers of what it recorded.
  answer?: unknown;
}

// The key of one sign-in, as the server gives it: 32 random bytes.
export interface DeviceKey {
  id: string;
  secret: string;
  // The last place something arrived in, 0 with none: a device that lost its database goes on after it.
  last: number;
}
