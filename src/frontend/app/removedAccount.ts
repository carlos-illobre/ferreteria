// RF-US-31: the account was taken away (Administración): the device forgets what «Salir» would take (RNF-29), all of it
// before leaving, and opens Ingreso. It hears it from the event channel and from every request refused meanwhile, and leaves
// once: another navigation would cut the one on its way, and the screen would stay as it was.
import { isTopPage } from "@lib/frame/isTopPage";

export interface RemovedAccount {
  leave: () => Promise<void>;
  // Somebody is in: theirs may be taken away too.
  signedIn: () => void;
}

export interface RemovedAccountSteps {
  // All that is theirs, also from the screen at once: Ingreso may take seconds to come (S11 A-1).
  forget: () => Promise<void>;
  toIngreso: () => void;
}

export const createRemovedAccount = ({ forget, toIngreso }: RemovedAccountSteps): RemovedAccount => {
  let hasLeft = false;
  return {
    leave: async () => {
      if (hasLeft) return;
      hasLeft = true;
      await forget();
      if (isTopPage()) toIngreso();
    },
    signedIn: () => void (hasLeft = false),
  };
};
