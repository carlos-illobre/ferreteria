// RF-CF-16 ADR-0049 §3.1 §3.3 §3.5 RF-US-29: loading or replacing a key. It is typed hidden and never comes back;
// the server tests it before keeping it and asks to confirm who acts; if the test fails, it says why and keeps none.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import {
  Button,
  ErrorText,
  Field,
  Input,
  Notice,
  Overlay,
  OverlayFoot,
} from "@modules/ui-kit/client/ui/index";
import { secretLooks } from "../secretLooks";
import { secretCatalog } from "@shared/secrets/secretCatalog";
import type { SecretShown } from "@shared/secrets/types";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SecretDialogs.module.css";

export interface LoadSecretDialogProps {
  secret: SecretShown;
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

// ADR-0049 §3.1 §3.5 RF-US-29: what happens to it, before saving; the person already confirmed who acts to get here.
const Notes = ({
  isReplacing,
  isConfirmedAgain,
}: {
  isReplacing: boolean;
  isConfirmedAgain: boolean;
}): JSX.Element => (
  <>
    <Notice tone="info" icon="eye-off" isInline>
      {isReplacing
        ? "La de ahora sigue andando hasta que la nueva pase la prueba. Después no se vuelve a mostrar."
        : "Antes de guardarla la probamos. Después no se vuelve a mostrar, ni siquiera a vos."}
    </Notice>
    <Notice tone={isConfirmedAgain ? "success" : "info"} icon="fingerprint" isInline>
      {isConfirmedAgain
        ? "Volviste a confirmar que sos vos. Tocá «Probar y guardar» otra vez."
        : "Ya confirmaste que sos vos. La clave no queda guardada en este dispositivo."}
    </Notice>
  </>
);

const Foot = (props: {
  canSave: boolean;
  isSaving: boolean;
  onSave: () => void;
  onClose: () => void;
}): JSX.Element => (
  <OverlayFoot back={{ label: "Cancelar", onClick: props.onClose }}>
    <Button
      data-shortcut="window.main"
      variant="primary"
      icon="shield-check"
      isDisabled={!props.canSave}
      isBusy={props.isSaving}
      onClick={props.onSave}
    >
      {props.isSaving ? "Probando…" : "Probar y guardar"}
    </Button>
  </OverlayFoot>
);

export const LoadSecretDialog = (props: LoadSecretDialogProps): JSX.Element => {
  const { secret, isSaving, refused } = props;
  const [value, setValue] = useState("");
  const look = secretLooks[secret.id];
  const isReplacing = secret.state !== "missing";
  const save = (): void => {
    if (value.trim() && !isSaving) props.onSave(value.trim());
  };
  return (
    <Overlay
      title={`${isReplacing ? "Reemplazar" : "Cargar"} la ${look.what}`}
      icon="key-round"
      isIconDesktopOnly
      foot={
        <Foot canSave={Boolean(value.trim())} isSaving={isSaving} onSave={save} onClose={props.onClose} />
      }
      width={480}
      onClose={props.onClose}
    >
      <div class={styles.body}>
        <p class={text.body}>{look.use}</p>
        <Field label="La clave" for="secret-value">
          <Input
            id="secret-value"
            value={value}
            isSecret
            hasFocus
            maxLength={secretCatalog[secret.id].maxLength}
            isInvalid={Boolean(refused)}
            placeholder="Pegala tal como te la dio el servicio"
            onInput={setValue}
            onEnter={save}
          />
        </Field>
        <Problem refused={refused} hasFailed={props.hasFailed} />
        <Notes isReplacing={isReplacing} isConfirmedAgain={props.isConfirmedAgain} />
      </div>
    </Overlay>
  );
};
