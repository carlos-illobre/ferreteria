// CU-04 RF-LP-21: «Quitar» a sheet that is not imported yet. What fails says so with «Reintentar» and leaves the screen as it was
// (RF-GE-02).
import { sameKey } from "@modules/ui-kit/client/ui/Toast/sameKey";
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { UnfinishedSheet } from "@shared/lists/sheetPathTypes";
import { discardSheet } from "./api";
import type { Lists } from "./createLists";
import { applyListsData } from "./runImport";

export const leaveSheet = (
  lists: Lists,
  { sheetId, file }: Pick<UnfinishedSheet, "sheetId" | "file">,
): void => {
  const send = sameKey((key) => discardSheet(sheetId, key));
  const leave = async (): Promise<boolean> => {
    const data = await send().catch(() => null);
    if (!data) return false;
    applyListsData(lists, data);
    showToast({ text: `No se importó «${file}»` });
    return true;
  };
  void leave().then(
    (isLeft) =>
      isLeft ||
      showFailure({
        ...{ text: "No se pudo quitar la planilla", retriedText: "Se quitó la planilla", isClosable: true },
        onRetry: leave,
      }),
  );
};
