// P-23 RF-CF-16 RF-US-29 ADR-0049 §3: the keys of the services the app uses, never shown back: loaded on a day,
// replaced or deleted, each tested first and confirmed; the GitHub project the requests' key works on, shown as it is
// and changed the same way (S3 SRV-2); the AI model of the photos and how it has been going (ADR-0034 §1, RF-CF-29); the notices of every change (ADR-0049 §3.4), beside them on the computer and on
// top on the phone.
// RF-CF-27: from the anomaly of a key about to expire (/secrets?renew), the steps to renew it open by themselves.
import type { JSX } from "preact";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Columns, MoreBelow, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import type { SecretId } from "@shared/secrets/secretCatalog";
import { getSecrets } from "./api";
import { AiCard } from "./components/AiCard";
import { AiFiguresCard } from "./components/AiFiguresCard";
import { CareCard } from "./components/CareCard";
import { RecipeAiCard } from "./components/RecipeAiCard";
import { RecentChanges } from "./components/RecentChanges";
import { SecretsCard } from "./components/SecretsCard";
import { SecretWindows } from "./components/SecretWindows";
import { createSecrets } from "./createSecrets";
import { renewAsked } from "./renewAsked";
import { secretsActions } from "./secretsActions";
import { SecretsContext, type SecretsStore } from "./SecretsContext";
import { useSecrets } from "./useSecrets";
import styles from "./SecretsScreen.module.css";

const loadSecrets = async (): Promise<SecretsStore> => {
  const secrets = createSecrets(await getSecrets());
  secrets.asking.value = renewAsked(secrets.data.value.secrets);
  return { ...secrets, ...secretsActions(secrets) };
};

const Keys = (): JSX.Element => {
  const store = useSecrets();
  const data = store.data.value;
  const onLoad = (id: SecretId): void => void store.ask({ kind: "load", id });
  const onDelete = (id: SecretId): void => void store.ask({ kind: "delete", id });
  return (
    <>
      <SecretsCard
        data={data}
        onLoad={onLoad}
        onDelete={onDelete}
        onRenew={(id) => void store.ask({ kind: "renew", id })}
        onRepo={() => void store.ask({ kind: "repo", id: "githubIssuesToken" })}
        onMail={() => void store.refresh()}
      />
      <AiCard
        data={data}
        onModel={() => void store.ask({ kind: "model" })}
        onLoad={onLoad}
        onDelete={onDelete}
      />
      {data.ai && <AiFiguresCard ai={data.ai} />}
      <RecipeAiCard
        data={data}
        onModel={() => void store.ask({ kind: "recipeModel" })}
        onLoad={onLoad}
        onDelete={onDelete}
      />
    </>
  );
};

const Body = (): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const { notices } = useSecrets().data.value;
  if (isPhone)
    return (
      <Stack>
        <PermissionNotices notices={notices} place="secrets" />
        <Keys />
        <CareCard />
      </Stack>
    );
  const hasChanges = notices.length > 0;
  return (
    <Columns
      side={hasChanges && <RecentChanges notices={notices} />}
      sideWidth="380px"
      gap="s5"
      class={styles.cols}
    >
      <div class={`${styles.keys} ${hasChanges ? "" : styles.isAlone}`}>
        <Stack gap="s5">
          <Keys />
        </Stack>
      </div>
      <MoreBelow over="page" />
    </Columns>
  );
};

export const SecretsScreen = (): JSX.Element | null => {
  const store = useLoaded(loadSecrets);
  if (!store) return null;
  return (
    <SecretsContext.Provider value={store}>
      <Body />
      <SecretWindows />
    </SecretsContext.Provider>
  );
};
