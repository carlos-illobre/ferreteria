// ADR-0034 §1 and §7, RF-CF-16, RF-US-29: choosing the model that reads the photos, with the most each photo costs and, once, what a
// free account means for them (RNF-22). With the key loaded, the server tries another model with it before keeping it; refused,
// it says why and the one there was stays.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ErrorText, Field, FormDialog, Notice, Select } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { aiModelIds, aiModels, aiProviderOf, type AiModelId } from "@shared/reading/aiModels";
import type { AiProvider } from "@shared/reading/aiProviders";
import type { AiChosen, SaveAiModel } from "@shared/secrets/types";
import { aiPriceText } from "../aiTexts";
import { aiModelProblems, secretBoxes } from "../secretProblems";
import styles from "./SecretDialogs.module.css";

export interface AiModelDialogProps {
  ai: AiChosen | null;
  isSaving: boolean;
  // Why the last try was not saved.
  refused: string | null;
  onSave: (sent: SaveAiModel) => void;
  onClose: () => void;
}

// RNF-22: the one place that warns of it.
const FreeAccount = ({ provider: { name, free } }: { provider: AiProvider }): JSX.Element | null =>
  free === null ? null : (
    <Notice tone="urgent" icon="triangle-alert" isInline>
      Si la cuenta de {name} es gratis, puede usar las fotos para mejorar sus productos.
    </Notice>
  );

export const AiModelDialog = (props: AiModelDialogProps): JSX.Element => {
  const [model, setModel] = useState<AiModelId>(props.ai?.model ?? "gemini-3.5-flash-lite");
  const provider = aiProviderOf(model);
  return (
    <FormDialog
      title={`${props.ai ? "Cambiar" : "Elegir"} el modelo que lee las fotos`}
      icon="scan-text"
      isIconDesktopOnly
      saveLook={{ variant: "primary", isBusy: props.isSaving }}
      problems={aiModelProblems(model, props.ai)}
      onSave={() => props.onSave({ model })}
      width={480}
      onClose={props.onClose}
    >
      <div class={styles.body}>
        <Field label="El modelo" for={secretBoxes.model}>
          <Select
            id={secretBoxes.model}
            label="El modelo"
            options={aiModelIds.map((id) => ({ value: id, label: aiModels[id].name }))}
            value={model}
            onChange={setModel}
          />
        </Field>
        {props.refused && <ErrorText>{props.refused}</ErrorText>}
        <p class={text.quiet}>{aiPriceText(model, new Date())}</p>
        <FreeAccount provider={provider} />
      </div>
    </FormDialog>
  );
};
