// CU-04 CU-27 RF-LP-02 RF-LP-18 RF-VP-05: what is done with a supplier's sheet, in its header.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { HeadActions, type HeadAction } from "@modules/ui-kit/client/ui/index";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { getSheetFile } from "../api";
import type { Sheet } from "../createSheet";
import { RedoRecipe } from "./LazyRedoRecipe";

// RF-LP-18, RF-VP-05: only for whoever may download it.
const downloadOf = ({ data }: Sheet): HeadAction[] => {
  if (!data.fileUrl) return [];
  const download = (): void => {
    void getSheetFile(data);
    showToast({ text: `Se descargó «${data.file}»`, icon: "download" });
  };
  return [{ label: "Descargar", icon: "download", onClick: download }];
};

// RF-LP-02: «Rehacer la receta», of a list somebody read, for whoever imports lists.
const redoOf = (ask: () => void): HeadAction[] =>
  canDo("lists.import") ? [{ label: "Rehacer la receta", icon: "refresh-cw", onClick: ask }] : [];

export const SheetActions = ({ sheet, sheetId }: { sheet: Sheet; sheetId: string }): JSX.Element => {
  const [isAsking, setIsAsking] = useState(false);
  const { supplier } = sheet.data;
  const actions = [...(supplier === null ? [] : redoOf(() => setIsAsking(true))), ...downloadOf(sheet)];
  return (
    <>
      {actions.length > 0 && <HeadActions actions={actions} />}
      {isAsking && supplier !== null && (
        <RedoRecipe sheetId={sheetId} supplier={supplier} onClose={() => setIsAsking(false)} />
      )}
    </>
  );
};
