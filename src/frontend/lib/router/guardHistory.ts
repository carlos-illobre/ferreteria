// RF-GE-13: the router's changes of screen, and the browser's back and forward, through leaveGuard. When «back» is heard
// the address has already changed: it is put back, so the screen and its address stay together while the question is
// open. Each entry of the history keeps its place in it (state.at), to know how far to go back to.
import { leaveGuard } from "./leaveGuard";

export interface GuardedPage {
  history: Pick<History, "state" | "go" | "replaceState">;
  pathname: () => string;
}

export interface HistoryGuard {
  // A change of screen of the app: change does it.
  go: (path: string, change: () => void) => void;
  // Before the router hears it: a stopped event goes no further.
  onPop: (event: Pick<PopStateEvent, "isTrusted" | "stopImmediatePropagation">) => void;
}

// Where the person is: the entry's place in the history, and the screen's path.
interface Spot {
  at: number;
  path: string;
  placeOf: () => number | undefined;
  arrive: (at: number) => void;
}

const spotOf = ({ history, pathname }: GuardedPage): Spot => {
  const placeOf = (): number | undefined => (history.state as { at?: number } | null)?.at;
  const spot: Spot = {
    at: 0,
    path: "",
    placeOf,
    arrive: (at) => {
      Object.assign(spot, { at, path: pathname() });
      if (placeOf() === undefined) history.replaceState({ ...(history.state as object | null), at }, "");
    },
  };
  spot.arrive(placeOf() ?? 0);
  return spot;
};

// Whether the router must not hear a change of the browser's: the person is asked first, or the address is being put back.
const holderOf = ({ history, pathname }: GuardedPage, spot: Spot): (() => boolean) => {
  let isRestoring = false;
  let isLetThrough = false;
  const holdBack = (by: number): void => {
    isRestoring = true;
    history.go(-by);
    leaveGuard.leave(() => {
      isLetThrough = true;
      history.go(by);
    });
  };
  // Back to the same screen (another address of its own) loses nothing.
  const wouldLose = (): boolean => !isLetThrough && pathname() !== spot.path && leaveGuard.hasUnsaved();
  return () => {
    if (isRestoring) {
      isRestoring = false;
      return true;
    }
    const to = spot.placeOf() ?? spot.at - 1;
    if (wouldLose()) {
      holdBack(to - spot.at);
      return true;
    }
    isLetThrough = false;
    spot.arrive(to);
    return false;
  };
};

export const guardHistory = (page: GuardedPage): HistoryGuard => {
  const spot = spotOf(page);
  const isHeld = holderOf(page, spot);
  return {
    go: (to, change) => {
      const move = (): void => {
        change();
        spot.arrive(spot.placeOf() ?? spot.at + 1);
      };
      if (to === spot.path) move();
      else leaveGuard.leave(move);
    },
    onPop: (event) => {
      // The app's own word to the router that it replaced the address (goHome): the same place, never asked.
      if (!event.isTrusted) spot.arrive(spot.at);
      else if (isHeld()) event.stopImmediatePropagation();
    },
  };
};
