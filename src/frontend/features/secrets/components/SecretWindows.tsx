// P-23: the window open on the secrets screen: loading a key, how to renew it, deleting it, the GitHub project of the
// requests or the AI model, each saying why its last try was refused. Leaving the page closes it.
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import type { SecretShown } from "@shared/secrets/types";
import { closeOnLeave } from "../closeOnLeave";
import type { SecretAsking } from "../createSecrets";
import { secretLooks } from "../secretLooks";
import type { SecretsStore } from "../SecretsContext";
import { useSecrets } from "../useSecrets";
import { AiModelDialog } from "./AiModelDialog";
import { DeleteSecretDialog } from "./DeleteSecretDialog";
import { IssuesRepoDialog } from "./IssuesRepoDialog";
import { LoadSecretDialog } from "./LoadSecretDialog";
import { RenewSecretDialog } from "./RenewSecretDialog";

// ADR-0049 §3.5: why the last key or project typed was not kept, in the words of the key asked about.
const refusedOf = (store: SecretsStore): string | null => {
  const refusal = store.refusal.value;
  const id = store.asking.value?.id ?? "githubIssuesToken";
  return refusal && (secretLooks[id].refusals[refusal] ?? "No se pudo probar. No se guardó.");
};

// S3 SRV-2: the GitHub project of the requests.
const RepoOpen = ({ refused }: { refused: string | null }): JSX.Element => {
  const store = useSecrets();
  return (
    <IssuesRepoDialog
      repo={store.data.value.issuesRepo}
      isSaving={store.isBusy.value}
      refused={refused}
      onSave={(repo) => void store.saveRepo(repo)}
      onClose={store.close}
    />
  );
};

// ADR-0034 §1: the AI model.
const ModelOpen = ({ hasKey, refused }: { hasKey: boolean; refused: string | null }): JSX.Element => {
  const store = useSecrets();
  return (
    <AiModelDialog
      ai={store.data.value.ai}
      hasKey={hasKey}
      isSaving={store.isBusy.value}
      refused={refused}
      onSave={(sent) => void store.saveModel(sent)}
      onClose={store.close}
    />
  );
};

// The window of one key: how to renew it (RF-CF-27), or loading it.
const KeyOpen = ({ secret, refused }: { secret: SecretShown; refused: string | null }): JSX.Element => {
  const store = useSecrets();
  const repo = store.data.value.issuesRepo;
  if (store.asking.value?.kind === "renew")
    return (
      <RenewSecretDialog
        secret={secret}
        repo={repo}
        onReplace={() => void store.ask({ kind: "load", id: secret.id })}
        onClose={store.close}
      />
    );
  return (
    <LoadSecretDialog
      secret={secret}
      repo={repo}
      isSaving={store.isBusy.value}
      refused={refused}
      hasFailed={store.hasFailed.value}
      isConfirmedAgain={store.isConfirmedAgain.value}
      onSave={(value) => void store.save(value)}
      onClose={store.close}
    />
  );
};

// What the window asked about needs: how to renew or load a key, the project, or the model.
const AskedWindow = ({ asking, secret }: { asking: SecretAsking; secret: SecretShown }): JSX.Element => {
  const refused = refusedOf(useSecrets());
  if (asking.kind === "repo") return <RepoOpen refused={refused} />;
  if (asking.kind === "model") return <ModelOpen hasKey={secret.state !== "missing"} refused={refused} />;
  return <KeyOpen secret={secret} refused={refused} />;
};

export const SecretWindows = (): JSX.Element | null => {
  const store = useSecrets();
  useEffect(() => closeOnLeave(window, store.close), []);
  const asking = store.asking.value;
  const secret = store.data.value.secrets.find(({ id }) => id === asking?.id);
  if (!asking || !secret) return null;
  if (asking.kind === "delete")
    return (
      <DeleteSecretDialog
        id={asking.id}
        isDeleting={store.isBusy.value}
        onDelete={() => void store.remove()}
        onClose={store.close}
      />
    );
  return <AskedWindow asking={asking} secret={secret} />;
};
