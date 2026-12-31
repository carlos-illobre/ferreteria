// ADR-0034 §1 and §7, RF-CF-16, RF-US-29: choosing the model that reads the photos and saying whether its account is free or
// paid, which the key does not tell. With the key loaded, the server tries another model with it before keeping it;
// refused, it says why and the one there was stays.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ErrorText, Field, FormDialog, Notice, Segmented, Select } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { aiModelIds, aiModels, aiProviderOf, type AiModelId } from "@shared/reading/aiModels";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { AiProvider } from "@shared/reading/aiProviders";
import type { AiPlan } from "@shared/reading/types";
import type { AiChosen, SaveAiModel } from "@shared/secrets/types";
import { aiPriceText } from "../aiTexts";
import { aiModelProblems, secretBoxes } from "../secretProblems";
import { FreeAccountNotice } from "./FreeAccountNotice";
import styles from "./SecretDialogs.module.css";

export interface AiModelDialogProps {
  ai: AiChosen | null;
  // The keys there are: another model is tried with its provider's.
  loaded: readonly SecretId[];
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

interface PlanFieldProps {
  provider: AiProvider;
  plan: AiPlan | "";
  onChange: (plan: AiPlan) => void;
}

const PlanField = ({ provider: { name, free }, plan, onChange }: PlanFieldProps): JSX.Element => {
  if (!free) return <p class={text.quiet}>{name} no tiene cuenta gratis: cada foto se paga.</p>;
  const label = `La cuenta de ${name} de la clave`;
  return (
    <Field label={label} for={secretBoxes.plan}>
      <Segmented<AiPlan | "">
        id={secretBoxes.plan}
        label={label}
        options={plans}
        value={plan}
        isBlock
        onChange={(value) => value && onChange(value)}
      />
      <span class={text.quieter}>
        La clave no lo dice. Si en {name} no cargaste un medio de pago, es gratis.
      </span>
    </Field>
  );
};

// What will happen with the key: tried with the one there is, or still to be loaded.
const KeyNote = ({ provider, isLoaded }: { provider: AiProvider; isLoaded: boolean }): JSX.Element => (
  <Notice tone="info" icon={isLoaded ? "shield-check" : "key-round"} isInline>
    {isLoaded
      ? `Si el modelo es otro, antes de guardarlo lo probamos con la clave de ${provider.name} que ya está.`
      : `Después falta cargar la clave de ${provider.name}, en esta misma pantalla.`}
  </Notice>
);

type Choice = { model: AiModelId; plan: AiPlan | "" };

const none: Choice = { model: "gemini-3.5-flash-lite", plan: "" };

// Another provider's account is another one: whether it is free is asked again.
const withModel = ({ model, plan }: Choice, next: AiModelId): Choice => {
  const provider = aiProviderOf(next);
  if (!provider.free) return { model: next, plan: "paid" };
  return { model: next, plan: provider === aiProviderOf(model) ? plan : "" };
};

export const AiModelDialog = (props: AiModelDialogProps): JSX.Element => {
  const [chosen, setChosen] = useState<Choice>(props.ai ?? none);
  const { model, plan } = chosen;
  const provider = aiProviderOf(model);
  return (
    <FormDialog
      title={`${props.ai ? "Cambiar" : "Elegir"} el modelo que lee las fotos`}
      icon="scan-text"
      isIconDesktopOnly
      saveLook={{ variant: "primary", isBusy: props.isSaving }}
      problems={aiModelProblems(chosen, props.ai)}
      onSave={() => plan && props.onSave({ model, plan })}
      width={480}
      onClose={props.onClose}
    >
      <div class={styles.body}>
        <ModelField
          model={model}
          refused={props.refused}
          onChange={(next) => setChosen(withModel(chosen, next))}
        />
        <PlanField provider={provider} plan={plan} onChange={(next) => setChosen({ model, plan: next })} />
        {plan === "free" && <FreeAccountNotice provider={provider} />}
        {plan === "paid" && <p class={text.quiet}>{aiPriceText(model, new Date())}</p>}
        <KeyNote provider={provider} isLoaded={props.loaded.includes(provider.key)} />
      </div>
    </FormDialog>
  );
};
