// ADR-0034 §1 and §7, RF-CF-16, RF-US-29: choosing the model that reads the photos and saying whether its account is free or
// paid, which the key does not tell. With the key loaded, the server tries another model with it before keeping it;
// refused, it says why and the one there was stays.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ErrorText, Field, FormDialog, Notice, Segmented, Select } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { aiModelIds, aiModels, type AiModelId } from "@shared/reading/aiModels";
import type { AiPlan } from "@shared/reading/types";
import type { AiChosen, SaveAiModel } from "@shared/secrets/types";
import { aiPriceText } from "../aiTexts";
import { aiModelProblems, secretBoxes } from "../secretProblems";
import { testAndSave } from "../testAndSave";
import { FreeAccountNotice } from "./FreeAccountNotice";
import styles from "./SecretDialogs.module.css";

export interface AiModelDialogProps {
  ai: AiChosen | null;
  hasKey: boolean;
  isSaving: boolean;
  // Why the last try was not saved.
  refused: string | null;
  onSave: (sent: SaveAiModel) => void;
  onClose: () => void;
}

const plans: { value: AiPlan; label: string }[] = [
  { value: "free", label: "Gratis" },
  { value: "paid", label: "Paga" },
];

const ModelField = ({
  model,
  refused,
  onChange,
}: {
  model: AiModelId;
  refused: string | null;
  onChange: (model: AiModelId) => void;
}): JSX.Element => (
  <>
    <Field label="El modelo" for={secretBoxes.model}>
      <Select
        id={secretBoxes.model}
        label="El modelo"
        options={aiModelIds.map((id) => ({ value: id, label: aiModels[id].name }))}
        value={model}
        onChange={onChange}
      />
    </Field>
    {refused && <ErrorText>{refused}</ErrorText>}
  </>
);

const PlanField = ({
  plan,
  onChange,
}: {
  plan: AiPlan | "";
  onChange: (plan: AiPlan) => void;
}): JSX.Element => (
  <Field label="La cuenta de Google de la clave" for={secretBoxes.plan}>
    <Segmented<AiPlan | "">
      id={secretBoxes.plan}
      label="La cuenta de Google de la clave"
      options={plans}
      value={plan}
      isBlock
      onChange={(value) => value && onChange(value)}
    />
    <span class={text.quieter}>
      La clave no lo dice. Si en Google AI Studio no cargaste un medio de pago, es gratis.
    </span>
  </Field>
);

// What the choice means: the photos with a free account, the price of a paid one, and the trial with the key there is.
const Notes = ({
  model,
  plan,
  isTried,
}: {
  model: AiModelId;
  plan: AiPlan | "";
  isTried: boolean;
}): JSX.Element => (
  <>
    {plan === "free" && <FreeAccountNotice />}
    {plan === "paid" && <p class={text.quiet}>{aiPriceText(model, new Date())}</p>}
    {isTried && (
      <Notice tone="info" icon="shield-check" isInline>
        Antes de guardarlo lo probamos con la clave que ya está cargada.
      </Notice>
    )}
  </>
);

const saveLookOf = (isTried: boolean, isSaving: boolean) =>
  isTried ? testAndSave(isSaving) : { saveLook: { variant: "primary" as const, isBusy: isSaving } };

const none = { model: "gemini-3.5-flash-lite", plan: "" } as const;

export const AiModelDialog = (props: AiModelDialogProps): JSX.Element => {
  const { ai } = props;
  const [chosen, setChosen] = useState<{ model: AiModelId; plan: AiPlan | "" }>(ai ?? none);
  const { model, plan } = chosen;
  const isTried = props.hasKey && model !== ai?.model;
  return (
    <FormDialog
      title={`${ai ? "Cambiar" : "Elegir"} el modelo que lee las fotos`}
      icon="scan-text"
      isIconDesktopOnly
      {...saveLookOf(isTried, props.isSaving)}
      problems={aiModelProblems(chosen, ai)}
      onSave={() => plan && props.onSave({ model, plan })}
      width={480}
      onClose={props.onClose}
    >
      <div class={styles.body}>
        <p class={text.body}>Lee los remitos, las facturas, las hojas del cuaderno y los comprobantes.</p>
        <ModelField
          model={model}
          refused={props.refused}
          onChange={(next) => setChosen({ ...chosen, model: next })}
        />
        <PlanField plan={plan} onChange={(next) => setChosen({ ...chosen, plan: next })} />
        <Notes model={model} plan={plan} isTried={isTried} />
      </div>
    </FormDialog>
  );
};
