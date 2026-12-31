// CU-26 RF-RS-31 (#474): «Hacer otro», once at a time: tapped twice, the second one would find nobody without a receipt, and take the
// person to the list instead of to the draft just made.
import { type ReadonlySignal, signal } from "@preact/signals";
import type { MakeReceipts } from "@shared/payslips/types";
import { makeReceipts } from "./api";
import { savePayroll } from "./savePayroll";

export interface AnotherMaker {
  isMaking: ReadonlySignal<boolean>;
  make: (asked: MakeReceipts, go: (path: string) => void) => Promise<void>;
}

export const anotherMaker = (): AnotherMaker => {
  const isMaking = signal(false);
  return {
    isMaking,
    make: async (asked, go) => {
      if (isMaking.value) return;
      isMaking.value = true;
      let made: string | undefined;
      const save = async (key: string): Promise<void> => {
        [made] = (await makeReceipts(asked, key)).ids;
      };
      await savePayroll(save, {
        ...{ failed: "No se pudo hacer otro recibo", saved: null },
        // Somebody else may have made it: it is in the list.
        reload: () => go(made === undefined ? "/payslips" : `/payslip/${made}`),
      });
      isMaking.value = false;
    },
  };
};
