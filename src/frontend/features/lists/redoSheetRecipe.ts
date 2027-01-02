// CU-04 RF-LP-02: asks for the recipe of a list in force to be written again, and goes to its path. What fails says so with «Reintentar» (RF-GE-02).
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { redoRecipe } from "./api";
import { pathAddress } from "./sheetAddress";

export const redoSheetRecipe = (sheetId: string, go: (address: string) => void): Promise<void> =>
  saveOrRetry(
    async (key) => {
      const path = await redoRecipe(sheetId, key);
      go(pathAddress(path.sheetId));
    },
    { text: "No se pudo rehacer la receta", retriedText: "Se está rehaciendo la receta", isClosable: true },
  );
