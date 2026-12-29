// RF-GE-13: what would lose something not saved waits for the person's answer, in one place for every screen. A screen
// says it has unsaved changes with useUnsaved; the question itself is the app's (asking: what goes on if they say yes).
import { signal } from "@preact/signals";

const declared = new Set<() => boolean>();
const asking = signal<(() => void) | null>(null);

export const leaveGuard = {
  asking,
  // Answers how to take it back.
  declare: (hasChanges: () => boolean): (() => void) => {
    declared.add(hasChanges);
    return () => void declared.delete(hasChanges);
  },
  hasUnsaved: (): boolean => [...declared].some((hasChanges) => hasChanges()),
  // Goes on at once with nothing to lose; asks otherwise.
  leave: (go: () => void): void => {
    if (leaveGuard.hasUnsaved()) asking.value = go;
    else go();
  },
  stay: (): void => void (asking.value = null),
  discard: (): void => {
    const go = asking.value;
    asking.value = null;
    go?.();
  },
};
