// P-23 RF-CF-16 RF-US-29 ADR-0049 §3: the keys of the services the app uses, never shown back: loaded on a day,
// replaced or deleted, each tested first and confirmed; the notices of every change on top (ADR-0049 §3.4).
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Columns, showToast, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { deleteSecret, getSecrets, saveSecret } from "./api";
import { CareCard } from "./components/CareCard";
import { DeleteSecretDialog } from "./components/DeleteSecretDialog";
import { LoadSecretDialog } from "./components/LoadSecretDialog";
import { SecretsCard } from "./components/SecretsCard";
import { secretLooks } from "./secretLooks";
import type { SecretId, SecretsData } from "./secretTypes";
import styles from "./SecretsScreen.module.css";

// What window is open: loading (or replacing) a key, or deleting one.
type Asking = { kind: "load" | "delete"; id: SecretId } | null;

const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);

const useSecretsWindows = (loaded: SecretsData | undefined) => {
  const [data, setData] = useState<SecretsData | null>(null);
  const [asking, setAsking] = useState<Asking>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const shown = data ?? loaded;
  const close = (): void => {
    setAsking(null);
    setRefused(null);
  };
  const done = (next: SecretsData, said: string): void => {
    setData(next);
    close();
    showToast({ text: said, icon: "circle-check" });
  };
  const save = async (id: SecretId, value: string): Promise<void> => {
    setIsBusy(true);
    const answer = await saveSecret(id, value);
    setIsBusy(false);
    if ("refused" in answer) setRefused(answer.refused);
    else done(answer, `${capital(secretLooks[id].what)} cargada.`);
  };
  const remove = async (id: SecretId): Promise<void> => {
    setIsBusy(true);
    const answer = await deleteSecret(id);
    setIsBusy(false);
    done(answer, `${capital(secretLooks[id].what)} borrada.`);
  };
  return { shown, asking, setAsking, isBusy, refused, close, save, remove };
};

type Windows = ReturnType<typeof useSecretsWindows>;

const Open = ({ windows }: { windows: Windows }): JSX.Element | null => {
  const { asking, shown } = windows;
  const secret = shown?.secrets.find(({ id }) => id === asking?.id);
  if (!asking || !secret) return null;
  if (asking.kind === "delete")
    return (
      <DeleteSecretDialog
        id={asking.id}
        isDeleting={windows.isBusy}
        onDelete={() => void windows.remove(asking.id)}
        onClose={windows.close}
      />
    );
  return (
    <LoadSecretDialog
      secret={secret}
      isSaving={windows.isBusy}
      refused={windows.refused}
      onSave={(value) => void windows.save(asking.id, value)}
      onClose={windows.close}
    />
  );
};

export const SecretsScreen = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const windows = useSecretsWindows(useLoaded(getSecrets));
  const data = windows.shown;
  if (!data) return null;
  const card = (
    <SecretsCard
      data={data}
      onLoad={(id) => windows.setAsking({ kind: "load", id })}
      onDelete={(id) => windows.setAsking({ kind: "delete", id })}
    />
  );
  const notices = <PermissionNotices notices={data.notices} place="secrets" />;
  return (
    <>
      {isPhone ? (
        <Stack>
          {notices}
          {card}
          <CareCard />
        </Stack>
      ) : (
        <Columns side={<CareCard />} sideWidth="380px" gap="s5" class={styles.cols}>
          <div class={styles.main}>
            {notices}
            {card}
          </div>
        </Columns>
      )}
      <Open windows={windows} />
    </>
  );
};
