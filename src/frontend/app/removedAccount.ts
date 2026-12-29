// RF-US-31: the account was taken away (Administración): the device forgets what «Salir» would take (RNF-29), all of it
// before leaving, and opens Ingreso. It hears it from the event channel and from every request refused meanwhile, and leaves
// once: another navigation would cut the one on its way, and the screen would stay as it was.
import { isTopPage } from "@lib/frame/isTopPage";
import { dropUnsaved } from "@modules/ui-kit/client/ui/Toast/sendUnsaved";
import { forgetWork } from "./personsWork";

export interface RemovedAccount {
  leave: () => Promise<void>;
  // Somebody is in: theirs may be taken away too.
  signedIn: () => void;
}

export const createRemovedAccount = (toIngreso: () => void): RemovedAccount => {
  let hasLeft = false;
  return {
    leave: async () => {
      if (hasLeft) return;
      hasLeft = true;
      dropUnsaved();
      await forgetWork();
      if (isTopPage()) toIngreso();
    },
    signedIn: () => void (hasLeft = false),
  };
};
