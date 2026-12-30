// RF-GE-13: a screen says it has changes not saved: leaving it asks first (leaveGuard).
import { useLayoutEffect, useRef } from "preact/hooks";
import { leaveGuard } from "./leaveGuard";

export const useUnsaved = (hasChanges: () => boolean): void => {
  const now = useRef(hasChanges);
  now.current = hasChanges;
  useLayoutEffect(() => leaveGuard.declare(() => now.current()), []);
};
