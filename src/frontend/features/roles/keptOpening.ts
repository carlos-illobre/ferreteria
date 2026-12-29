// RF-US-24 RF-US-36: giving or taking a role of one's own that changes what one may do opens the screen again
// (screenReload): it comes back with the same role open. Taken once.
import type { Role } from "@shared/roles/types";

export interface Opening {
  id: string;
  isPageOpen: boolean;
}

let kept: Opening | null = null;

export const keptOpening = {
  keep: (opening: Opening | null): void => {
    kept = opening;
  },
  take: (roles: Role[]): Opening | null => {
    const opening = kept;
    kept = null;
    return roles.some(({ id }) => id === opening?.id) ? opening : null;
  },
};
