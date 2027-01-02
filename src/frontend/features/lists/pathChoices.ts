// CU-04 RF-LP-06 RF-LP-20 RF-LP-21: what a person does in Planillas with a sheet on its way, and with the VAT of a list in force: opens its question or its
// window, imports one older all the same, and says whether the prices include VAT, which was answered wrong.
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { SheetPath } from "@shared/lists/sheetPathTypes";
import type { SupplierList } from "@shared/lists/types";
import { changeListVat, decideSheet, getListsData, getSheetPath } from "./api";
import type { Lists } from "./createLists";
import { applyListsData, showPath } from "./runImport";

export interface PathChoices {
  closeWindow: () => void;
  // «Contestar»: its question, or its window.
  openPath: (sheetId: string) => void;
  importOlder: (path: SheetPath) => void;
  askVat: (list: SupplierList) => void;
  changeVat: (list: SupplierList, isWithVat: boolean) => void;
}

interface Saving {
  save: (key: string) => Promise<unknown>;
  text: string;
  retriedText: string;
}

// The window closes once it is saved; if it is not, it says so and the window stays.
const sendFrom = (lists: Lists, { save, ...texts }: Saving): void => {
  lists.isSending.value = true;
  const send = async (key: string): Promise<void> => {
    await save(key);
    lists.window.value = null;
  };
  void saveOrRetry(send, { ...texts, isClosable: true }).finally(() => void (lists.isSending.value = false));
};

const openPath = async (lists: Lists, sheetId: string, go: (address: string) => void): Promise<void> => {
  const path = await getSheetPath(sheetId).catch(() => null);
  if (path) return showPath(lists, path, go);
  showToast({ text: "No se pudo abrir esa planilla", icon: "wifi-off" });
};

const importOlder = (lists: Lists, { sheetId }: SheetPath, go: (address: string) => void): void =>
  sendFrom(lists, {
    ...{ text: "No se pudo importar la planilla", retriedText: "Se importó la planilla" },
    save: async (key) => {
      const path = await decideSheet({ sheetId, decision: "import" }, key);
      applyListsData(lists, await getListsData());
      showPath(lists, path, go);
    },
  });

const changeVat = (lists: Lists, { sheetId, supplier }: SupplierList, isWithVat: boolean): void => {
  if (sheetId === undefined) return;
  sendFrom(lists, {
    ...{ text: "No se pudo cambiar el IVA", retriedText: "Se cambió el IVA" },
    save: async (key) => {
      applyListsData(lists, await changeListVat({ sheetId, isWithVat }, key));
      const said = isWithVat ? "incluyen" : "no incluyen";
      showToast({ isOk: true, text: `Los precios de ${supplier ?? "esa lista"} ${said} IVA` });
    },
  });
};

export const pathChoices = (lists: Lists, go: (address: string) => void): PathChoices => ({
  closeWindow: () => void (lists.window.value = null),
  openPath: (sheetId) => void openPath(lists, sheetId, go),
  importOlder: (path) => importOlder(lists, path, go),
  askVat: (list) => void (lists.window.value = { kind: "vat", list }),
  changeVat: (list, isWithVat) => changeVat(lists, list, isWithVat),
});
