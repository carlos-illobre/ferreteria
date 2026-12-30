// RF-GE-13: the one question before what was not saved is lost by leaving, whatever screen it is.
import type { JSX } from "preact";
import { DiscardDialog } from "@domain/DiscardButton/DiscardDialog";
import { leaveGuard } from "@lib/router/leaveGuard";

export const LeaveQuestion = (): JSX.Element | null =>
  leaveGuard.asking.value && <DiscardDialog onClose={leaveGuard.stay} onDiscard={leaveGuard.discard} />;
