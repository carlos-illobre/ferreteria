// What the host gives the module once (ADR-0056 §3): its kinds, built with buildNoticeKinds, and how it makes ids.
import type { NoticeKinds } from "../shared/types";

export interface NoticeSetup<Kinds extends NoticeKinds = NoticeKinds> {
  kinds: Kinds;
  newId(now: Date): string;
}
