// RF-US-24 RF-US-38: a change of what the one looking may do opens the screen again (screenReload): it comes back with the same
// person open. Leaving for another screen forgets them: by then the address is another. Taken once.
let kept: string | null = null;

export const keptPerson = {
  leave: (email: string | null, isStillHere: boolean): void => {
    kept = isStillHere ? email : null;
  },
  take: (): string | null => {
    const email = kept;
    kept = null;
    return email;
  },
};
