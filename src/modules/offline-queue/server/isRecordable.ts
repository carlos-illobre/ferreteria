// ADR-0060 §5: whether a review can still be recorded: what is no operation, or is already there, can only be left out.
import { ownReasons } from "./ownReasons";

export const isRecordable = (reasons: readonly string[]): boolean =>
  !reasons.includes(ownReasons.malformed) && !reasons.includes(ownReasons.repeated);
