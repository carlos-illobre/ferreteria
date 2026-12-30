// RF-VE-15: whether whoever is in confirms before charging a sale, as the server said it with their account; in a cut, as the
// device's copy of it says. On until it is known otherwise.
import { signal } from "@preact/signals";
import type { SignedInAccount } from "@shared/login/types";

const isOn = signal(true);

export const chargeAsk = {
  isOn: (): boolean => isOn.value,
  // A copy from before has nothing of it.
  keep: ({ asksBeforeCharge }: Partial<Pick<SignedInAccount, "asksBeforeCharge">>): void =>
    void (isOn.value = asksBeforeCharge !== false),
};
