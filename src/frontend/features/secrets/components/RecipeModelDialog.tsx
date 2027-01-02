// ADR-0067 §9, RF-CF-16, RF-US-29: choosing the model that learns how a new supplier's list is read, with the most each answer costs.
// With its key loaded, the server tries another model with it before keeping it; refused, it says why.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ErrorText, Field, FormDialog, Select } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { recipeModelIds, recipeModels, type RecipeModelId } from "@shared/reading/recipeModels";
import type { SaveRecipeModel } from "@shared/secrets/types";
import { recipePriceText } from "../aiTexts";
import { aiModelProblems, secretBoxes } from "../secretProblems";
import styles from "./SecretDialogs.module.css";

export interface RecipeModelDialogProps {
  model: RecipeModelId | null;
  isSaving: boolean;
  // Why the last try was not saved.
  refused: string | null;
  onSave: (sent: SaveRecipeModel) => void;
  onClose: () => void;
}

export const RecipeModelDialog = (props: RecipeModelDialogProps): JSX.Element => {
  const [model, setModel] = useState<RecipeModelId>(props.model ?? (recipeModelIds[0] as RecipeModelId));
  return (
    <FormDialog
      title={`${props.model ? "Cambiar" : "Elegir"} el modelo de las listas nuevas`}
      icon="file-spreadsheet"
      isIconDesktopOnly
      saveLook={{ variant: "primary", isBusy: props.isSaving }}
      problems={aiModelProblems(model, props.model && { model: props.model })}
      onSave={() => props.onSave({ model })}
      width={480}
      onClose={props.onClose}
    >
      <div class={styles.body}>
        <Field label="El modelo" for={secretBoxes.model}>
          <Select
            id={secretBoxes.model}
            label="El modelo"
            options={recipeModelIds.map((id) => ({ value: id, label: recipeModels[id].name }))}
            value={model}
            onChange={setModel}
          />
        </Field>
        {props.refused && <ErrorText>{props.refused}</ErrorText>}
        <p class={text.quiet}>{recipePriceText(model, new Date())}</p>
      </div>
    </FormDialog>
  );
};
