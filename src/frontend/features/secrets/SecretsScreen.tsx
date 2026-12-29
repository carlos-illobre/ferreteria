// P-23 RF-CF-16 RF-US-29 ADR-0049 §3: the keys of the services the app uses, never shown back: loaded on a day,
// replaced or deleted, each tested first and confirmed; the GitHub project the requests' key works on, shown as it is
// and changed the same way (S3 SRV-2); the notices of every change on top (ADR-0049 §3.4),
// under the one of a key about to expire, with how to renew it (RF-CF-27).
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Columns, LinkButton, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { getSecrets } from "./api";
import { closeOnLeave } from "./closeOnLeave";
import { CareCard } from "./components/CareCard";
import { DeleteSecretDialog } from "./components/DeleteSecretDialog";
import { IssuesRepoDialog } from "./components/IssuesRepoDialog";
import { LoadSecretDialog } from "./components/LoadSecretDialog";
import { RenewSecretDialog } from "./components/RenewSecretDialog";
import { SecretsCard } from "./components/SecretsCard";
import type { SecretShown } from "@shared/secrets/types";
import { createSecrets } from "./createSecrets";
import { secretLooks } from "./secretLooks";
import { secretsActions } from "./secretsActions";
import { SecretsContext, type SecretsStore } from "./SecretsContext";
import { useSecrets } from "./useSecrets";
import styles from "./SecretsScreen.module.css";

const loadSecrets = async (): Promise<SecretsStore> => {
  const secrets = createSecrets(await getSecrets());
  return { ...secrets, ...secretsActions(secrets) };
};

// ADR-0049 §3.5: why the last key or project typed was not kept, in the words of the key asked about.
const refusedOf = (store: SecretsStore): string | null => {
  const refusal = store.refusal.value;
  const id = store.asking.value?.id ?? "githubIssuesToken";
  return refusal && secretLooks[id].refusals[refusal];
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

const Open = (): JSX.Element | null => {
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
  const refused = refusedOf(store);
  if (asking.kind === "repo") return <RepoOpen refused={refused} />;
  return <KeyOpen secret={secret} refused={refused} />;
};

// ADR-0049 §3.4: every change; over them, the key about to expire, with how to renew it (RF-CF-27).
const Notices = (): JSX.Element => {
  const store = useSecrets();
  const { notices } = store.data.value;
  const renew = (
    <LinkButton onClick={() => void store.ask({ kind: "renew", id: "githubIssuesToken" })}>
      Cómo renovarla
    </LinkButton>
  );
  return (
    <>
      <PermissionNotices notices={notices} place="secretsExpiry" action={renew} />
      <PermissionNotices notices={notices} place="secrets" />
    </>
  );
};

const Body = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const store = useSecrets();
  const data = store.data.value;
  const card = (
    <SecretsCard
      data={data}
      onLoad={(id) => void store.ask({ kind: "load", id })}
      onDelete={(id) => void store.ask({ kind: "delete", id })}
      onRenew={(id) => void store.ask({ kind: "renew", id })}
      onRepo={() => void store.ask({ kind: "repo", id: "githubIssuesToken" })}
      onMail={() => void store.refresh()}
    />
  );
  const notices = <Notices />;
  if (isPhone)
    return (
      <Stack>
        {notices}
        {card}
        <CareCard />
      </Stack>
    );
  return (
    <Columns side={<CareCard />} sideWidth="380px" gap="s5" class={styles.cols}>
      <div class={styles.main}>
        {notices}
        {card}
      </div>
    </Columns>
  );
};

export const SecretsScreen = (): JSX.Element | null => {
  const store = useLoaded(loadSecrets);
  if (!store) return null;
  return (
    <SecretsContext.Provider value={store}>
      <Body />
      <Open />
    </SecretsContext.Provider>
  );
};
