// RF-CF-16 ADR-0049 §3.1 §3.3 §3.5 RF-US-29: loading or replacing a key. It is typed hidden and never comes back;
// the server tests it before keeping it and asks to confirm who acts; if the test fails, it says why and keeps none.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Disclosure, ErrorText, Field, FormDialog, Input, Notice } from "@modules/ui-kit/client/ui/index";
import { secretLooks } from "../secretLooks";
import { secretCatalog, type SecretId } from "@shared/secrets/secretCatalog";
import type { SecretShown } from "@shared/secrets/types";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { AnthropicKeySteps, GoogleKeySteps } from "./AiKeySteps";
import { NewKeySteps } from "./RenewSteps";
import { keyProblems, secretBoxes } from "../secretProblems";
import { testAndSave } from "../testAndSave";
import styles from "./SecretDialogs.module.css";

export interface LoadSecretDialogProps {
  secret: SecretShown;
  // RF-CF-27: the GitHub project the steps to get the first key name.
  repo: string | null;
  isSaving: boolean;
  // Why the last try was not saved.
  refused: string | null;
  // S3 PAN-1: the last try could not reach the server; the key stays here, never in a notice, and goes again from
  // «Probar y guardar».
  hasFailed: boolean;
  // RF-US-29: the confirmation ran out while typing and the person confirmed again: the key goes once more.
  isConfirmedAgain: boolean;
  onSave: (value: string) => void;
  onClose: () => void;
}

// Why the last try was not kept: refused by its test, or it could not be sent (S3 PAN-1: said here, never in a
// notice that could send the key again).
const Problem = ({
  refused,
  hasFailed,
}: {
  refused: string | null;
  hasFailed: boolean;
}): JSX.Element | null => {
  if (refused) return <ErrorText>{refused}</ErrorText>;
  if (!hasFailed) return null;
  return (
    <ErrorText>No se pudo guardar la clave. Revisá la conexión y tocá «Probar y guardar» otra vez.</ErrorText>
  );
};

// RF-US-29: the key was not sent yet.
const ConfirmedAgain = (): JSX.Element => (
  <Notice tone="success" icon="fingerprint" isInline>
    Volviste a confirmar que sos vos. Tocá «Probar y guardar» otra vez.
  </Notice>
);

// RF-CF-27: the first key, step by step, a tap away.
const steps: Record<SecretId, [where: string, Steps: (props: { repo: string | null }) => JSX.Element]> = {
  githubIssuesToken: ["GitHub", ({ repo }) => <NewKeySteps repo={repo} isFieldHere />],
  photoGeminiKey: ["Google", GoogleKeySteps],
  photoClaudeKey: ["Anthropic", AnthropicKeySteps],
  recipeGeminiKey: ["Google", GoogleKeySteps],
  recipeClaudeKey: ["Anthropic", AnthropicKeySteps],
};

const HowToGet = ({ id, repo }: { id: SecretId; repo: string | null }): JSX.Element => {
  const [where, Steps] = steps[id];
  return (
    <Disclosure summary={`Cómo conseguirla en ${where}`}>
      <Steps repo={repo} />
    </Disclosure>
  );
};

export const LoadSecretDialog = (props: LoadSecretDialogProps): JSX.Element => {
  const { secret, isSaving, refused } = props;
  const [value, setValue] = useState("");
  const look = secretLooks[secret.id];
  const isReplacing = secret.state !== "missing";
  const save = (): void => (isSaving ? undefined : props.onSave(value.trim()));
  return (
    <FormDialog
      title={`${isReplacing ? "Reemplazar" : "Cargar"} la ${look.what}`}
      icon="key-round"
      isIconDesktopOnly
      {...testAndSave(isSaving)}
      problems={keyProblems(value)}
      onSave={save}
      width={480}
      onClose={props.onClose}
    >
      <div class={styles.body}>
        {look.use && <p class={text.body}>{look.use}</p>}
        {!isReplacing && <HowToGet id={secret.id} repo={props.repo} />}
        <Field label="La clave" for={secretBoxes.key}>
          <Input
            id={secretBoxes.key}
            value={value}
            isSecret
            hasFocus
            maxLength={secretCatalog[secret.id].maxLength}
            isInvalid={Boolean(refused)}
            placeholder="Pegala tal como te la dio el servicio"
            onInput={setValue}
            onSave={save}
          />
        </Field>
        <Problem refused={refused} hasFailed={props.hasFailed} />
        {props.isConfirmedAgain && <ConfirmedAgain />}
      </div>
    </FormDialog>
  );
};
