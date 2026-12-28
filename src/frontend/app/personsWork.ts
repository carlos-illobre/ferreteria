// RNF-29, S11 NEW-7: what the person leaves in this browser when they go, and what of theirs is not lost: the sale in
// progress and the catalog are forgotten; what they were told was done goes to the server, or is kept for them.
import { forgetCatalog } from "@domain/DeviceCatalog/deviceCatalog";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { forgetKeptDrawing } from "@features/processes/forgetKeptDrawing";
import { forgetKeptSale } from "@features/sell/keptSale";
import { dropFailures } from "@modules/ui-kit/client/ui/Toast/dropFailures";
import { sendWaiting } from "@modules/ui-kit/client/ui/Toast/sendWaiting";
import { keptPosts } from "./keptPosts";

// RNF-29: what the person leaves in the browser goes, whichever way they leave; answers once the catalog went too.
export const forgetWork = (): Promise<void> => {
  whoIsIn.value = null;
  dropFailures();
  forgetKeptSale();
  forgetKeptDrawing();
  return forgetCatalog();
};

// S11 NEW-7: everything of this tab the server does not have yet goes now, kept on the device until it is saved.
export const keepUnsaved = (): Promise<void> => {
  const who = whoIsIn.peek();
  const sent = sendWaiting();
  if (who !== null) keptPosts.keep(who);
  return sent;
};

// S11 NEW-7: what this account had done here and could not be saved before it left.
export const sendKept = async (who: string): Promise<void> => {
  await keptPosts.send(who);
  if (whoIsIn.peek() === who) keptPosts.say(who);
};
