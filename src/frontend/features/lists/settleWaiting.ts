// CU-04 RF-LP-20: what a person decides of a sheet that leaves doubts: «Importar igual» or «No importar». What fails says so with
// «Reintentar» and leaves the screen as it was (RF-GE-02).
import { sameKey } from "@modules/ui-kit/client/ui/Toast/sameKey";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { SupplierList } from "@shared/lists/types";
import { discardWaiting, importWaiting } from "./api";
import type { Lists } from "./createLists";
import { applyListsData, showAnswer } from "./runImport";

// Done once, however many times it is tried.
const tried = async (text: string, retriedText: string, act: () => Promise<void>): Promise<void> => {
  const send = (): Promise<boolean> =>
    act().then(
      () => true,
      () => false,
    );
  if (!(await send())) showFailure({ text, retriedText, isClosable: true, onRetry: send });
};

export const importAnyway = (lists: Lists, openAnomalies: () => void): void => {
  const list = lists.waiting.value as SupplierList;
  const send = sameKey((key) => importWaiting(list, key));
  void tried("No se pudo importar la planilla", "Se envió la planilla", async () =>
    showAnswer(lists, await send(), openAnomalies),
  );
};

export const leaveWaiting = (lists: Lists): void => {
  const list = lists.waiting.value as SupplierList;
  const send = sameKey((key) => discardWaiting(list, key));
  void tried("No se pudo sacar la planilla", "Se sacó la planilla", async () => {
    applyListsData(lists, await send());
    showToast({ text: `No se importó «${list.file}»` });
  });
};
