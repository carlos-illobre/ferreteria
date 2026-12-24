// P-23 RF-CF-16 RF-US-29 ADR-0049 §3: the keys of the services the app uses, never shown back: loaded on a day,
// replaced or deleted, each tested first and confirmed; the notices of every change on top (ADR-0049 §3.4).
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Columns, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { getSecrets } from "./api";
import { closeOnLeave } from "./closeOnLeave";
import { CareCard } from "./components/CareCard";
import { DeleteSecretDialog } from "./components/DeleteSecretDialog";
import { LoadSecretDialog } from "./components/LoadSecretDialog";
import { SecretsCard } from "./components/SecretsCard";
import { createSecrets } from "./createSecrets";
import { secretLooks } from "./secretLooks";
import { secretsActions } from "./secretsActions";
import { SecretsContext, type SecretsStore } from "./SecretsContext";
import { useSecrets } from "./useSecrets";
import styles from "./SecretsScreen.module.css";

const loadSecrets = async (): Promise<SecretsStore> => {
  const secrets = createSecrets(await getSecrets());
  const store = { ...secrets, ...secretsActions(secrets) };
  void store.resume();
  return store;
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
  const refusal = store.refusal.value;
  return (
    <LoadSecretDialog
      secret={secret}
      isSaving={store.isBusy.value}
      refused={refusal && secretLooks[asking.id].refusals[refusal]}
      hasFailed={store.hasFailed.value}
      isConfirmedAgain={store.isConfirmedAgain.value}
      onSave={(value) => void store.save(value)}
      onClose={store.close}
    />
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
    />
  );
  const notices = <PermissionNotices notices={data.notices} place="secrets" />;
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
