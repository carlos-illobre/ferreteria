// ADR-0060 §5: whether a review can still be recorded: what is no operation, or is already there, can only be left out.
import { ownReasons } from "./ownReasons";

export const isRecordable = (reason: string): boolean =>
  reason !== ownReasons.malformed && reason !== ownReasons.repeated;
