// P-23: the window open on the secrets screen: loading a key, how to renew it, deleting it, the GitHub project of the
// requests or the AI model, each saying why its last try was refused. Leaving the page closes it.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { aiProviderOf } from "@shared/reading/aiModels";
import { aiProviderIds, aiProviders } from "@shared/reading/aiProviders";
import { recipeKeyOf } from "@shared/reading/recipeModels";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SaveAiModel, SaveRecipeModel, SecretShown } from "@shared/secrets/types";
import { closeOnLeave } from "../closeOnLeave";
import { secretLooks } from "../secretLooks";
import type { SecretsStore } from "../SecretsContext";
import { useSecrets } from "../useSecrets";
import { AiModelDialog } from "./AiModelDialog";
import { DeleteSecretDialog } from "./DeleteSecretDialog";
import { IssuesRepoDialog } from "./IssuesRepoDialog";
import { LoadSecretDialog } from "./LoadSecretDialog";
import { RecipeModelDialog } from "./RecipeModelDialog";
import { RenewSecretDialog } from "./RenewSecretDialog";

// ADR-0049 §3.5: why the last key, project or model was not kept, in the words of the key it was tried with.
const refusedOf = (store: SecretsStore, id: SecretId): string | null => {
  const refusal = store.refusal.value;
  return refusal && (secretLooks[id].refusals[refusal] ?? "No se pudo probar. No se guardó.");
};

// S3 SRV-2: the GitHub project of the requests.
const RepoOpen = (): JSX.Element => {
  const store = useSecrets();
  return (
    <IssuesRepoDialog
      repo={store.data.value.issuesRepo}
      isSaving={store.isBusy.value}
      refused={refusedOf(store, "githubIssuesToken")}
      onSave={(repo) => void store.saveRepo(repo)}
      onClose={store.close}
    />
  );
};

// ADR-0034 §1: the AI model.
const ModelOpen = (): JSX.Element => {
  const store = useSecrets();
  const [sent, setSent] = useState<SaveAiModel | null>(null);
  const { ai } = store.data.value;
  return (
    <AiModelDialog
      ai={ai}
      isSaving={store.isBusy.value}
      refused={sent && refusedOf(store, aiProviderOf(sent.model).key)}
      onSave={(chosen) => {
        setSent(chosen);
        void store.saveModel(chosen);
      }}
      onClose={store.close}
    />
  );
};

// ADR-0067 §9: the one of the suppliers' lists.
const RecipeModelOpen = (): JSX.Element => {
  const store = useSecrets();
  const [sent, setSent] = useState<SaveRecipeModel | null>(null);
  return (
    <RecipeModelDialog
      model={store.data.value.recipeModel}
      isSaving={store.isBusy.value}
      refused={sent && refusedOf(store, recipeKeyOf(sent.model))}
      onSave={(chosen) => {
        setSent(chosen);
        void store.saveRecipeModel(chosen);
      }}
      onClose={store.close}
    />
  );
};

const LoadOpen = ({ secret }: { secret: SecretShown }): JSX.Element => {
  const store = useSecrets();
  return (
    <LoadSecretDialog
      secret={secret}
      repo={store.data.value.issuesRepo}
      isSaving={store.isBusy.value}
      refused={refusedOf(store, secret.id)}
      hasFailed={store.hasFailed.value}
      isConfirmedAgain={store.isConfirmedAgain.value}
      onSave={(value) => void store.save(value)}
      onClose={store.close}
    />
  );
};

// RF-CF-27: how to renew it.
const RenewOpen = ({ secret }: { secret: SecretShown }): JSX.Element => {
  const store = useSecrets();
  return (
    <RenewSecretDialog
      secret={secret}
      repo={store.data.value.issuesRepo}
      onReplace={() => void store.ask({ kind: "load", id: secret.id })}
      onClose={store.close}
    />
  );
};

const DeleteOpen = ({ secret }: { secret: SecretShown }): JSX.Element => {
  const store = useSecrets();
  const { ai, recipeModel } = store.data.value;
  const inUse = [ai && aiProviderOf(ai.model).key, recipeModel && recipeKeyOf(recipeModel)];
  const isOfAi = aiProviderIds.some((id) =>
    [aiProviders[id].key, aiProviders[id].recipeKey].some((key) => key === secret.id),
  );
  return (
    <DeleteSecretDialog
      id={secret.id}
      isUnused={isOfAi && !inUse.includes(secret.id)}
      isDeleting={store.isBusy.value}
      onDelete={() => void store.remove()}
      onClose={store.close}
    />
  );
};

const ofOneKey = { load: LoadOpen, renew: RenewOpen, delete: DeleteOpen, repo: RepoOpen };

export const SecretWindows = (): JSX.Element | null => {
  const store = useSecrets();
  useEffect(() => closeOnLeave(window, store.close), []);
  const asking = store.asking.value;
  if (!asking) return null;
  if (asking.kind === "model") return <ModelOpen />;
  if (asking.kind === "recipeModel") return <RecipeModelOpen />;
  const secret = store.data.value.secrets.find(({ id }) => id === asking.id);
  const Window = ofOneKey[asking.kind];
  return secret ? <Window secret={secret} /> : null;
};
