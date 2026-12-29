// CU-28 RF-US-29 ADR-0049 §3 ADR-0062 §2: the two keys of the business Gmail's own Google project, tried before they are kept. The id shows; the secret is typed hidden and never comes back.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { is } from "valibot";
import { ErrorText, Field, Input, Notice, Overlay } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { mailClientIdSchema, mailKeyLength } from "@shared/mail/schemas";
import type { MailClientRefusal } from "@shared/mail/types";
import { useGmail } from "../useGmail";
import { TestAndSaveFoot } from "./TestAndSaveFoot";
import styles from "./SecretDialogs.module.css";

const refusals: Record<MailClientRefusal, string> = {
  rejected:
    "Google no aceptó estas claves: alguna está mal copiada o no son del mismo proyecto. No se guardaron.",
  unreachable: "No pudimos hablar con Google para probarlas. No se guardaron: probá de nuevo en un rato.",
};

const Problem = (): JSX.Element | null => {
  const { refusal, hasFailed } = useGmail();
  if (refusal.value) return <ErrorText>{refusals[refusal.value]}</ErrorText>;
  if (!hasFailed.value) return null;
  return (
    <ErrorText>
      No se pudieron guardar las claves. Revisá la conexión y tocá «Probar y guardar» otra vez.
    </ErrorText>
  );
};

const Notes = (): JSX.Element => {
  const isAgain = useGmail().isConfirmedAgain.value;
  return (
    <>
      <Notice tone="info" icon="eye-off" isInline>
        Antes de guardarlas las probamos. El secreto no se vuelve a mostrar, ni siquiera a vos.
      </Notice>
      <Notice tone={isAgain ? "success" : "info"} icon="fingerprint" isInline>
        {isAgain
          ? "Volviste a confirmar que sos vos. Tocá «Probar y guardar» otra vez."
          : "Ya confirmaste que sos vos. Las claves no quedan guardadas en este dispositivo."}
      </Notice>
    </>
  );
};

interface IdFieldProps {
  id: string;
  onInput: (id: string) => void;
}

const IdField = ({ id, onInput }: IdFieldProps): JSX.Element => {
  const isWrong = id.trim() !== "" && !is(mailClientIdSchema, id);
  return (
    <>
      <Field label="ID de cliente" for="gmail-client-id">
        <Input
          id="gmail-client-id"
          value={id}
          hasFocus
          maxLength={mailKeyLength}
          isInvalid={isWrong}
          placeholder="Termina en .apps.googleusercontent.com"
          onInput={onInput}
        />
      </Field>
      {isWrong && <ErrorText>Tiene que terminar en .apps.googleusercontent.com</ErrorText>}
    </>
  );
};

export const GmailClientDialog = (): JSX.Element => {
  const store = useGmail();
  const [id, setId] = useState(store.data.value.clientId ?? "");
  const [secret, setSecret] = useState("");
  const isSaving = store.isBusy.value;
  const canSave = is(mailClientIdSchema, id) && secret.trim() !== "";
  const save = (): void => {
    if (canSave && !isSaving) void store.saveClient({ id: id.trim(), secret: secret.trim() });
  };
  return (
    <Overlay
      title="Cargar las claves de Google"
      icon="key-round"
      isIconDesktopOnly
      foot={<TestAndSaveFoot canSave={canSave} isSaving={isSaving} onSave={save} onClose={store.close} />}
      width={480}
      onClose={store.close}
    >
      <div class={styles.body}>
        <p class={text.body}>Son las dos claves del proyecto de Google que creó el Gmail del negocio.</p>
        <IdField id={id} onInput={setId} />
        <Field label="Secreto del cliente" for="gmail-client-secret">
          <Input
            id="gmail-client-secret"
            value={secret}
            isSecret
            maxLength={mailKeyLength}
            isInvalid={store.refusal.value === "rejected"}
            placeholder="Pegalo tal como te lo dio Google"
            onInput={setSecret}
            onEnter={save}
          />
        </Field>
        <Problem />
        <Notes />
      </div>
    </Overlay>
  );
};
