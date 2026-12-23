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
import type { SecretShown } from "../secretTypes";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SecretDialogs.module.css";

export interface LoadSecretDialogProps {
  secret: SecretShown;
  isSaving: boolean;
  // Why the last try was not saved.
  refused: string | null;
  onSave: (value: string) => void;
  onClose: () => void;
}

// ADR-0049 §3.1 §3.5 RF-US-29: what happens to it, before saving.
const Notes = ({ isReplacing }: { isReplacing: boolean }): JSX.Element => (
  <>
    <Notice tone="info" icon="eye-off" isInline>
      {isReplacing
        ? "La de ahora sigue andando hasta que la nueva pase la prueba. Después no se vuelve a mostrar."
        : "Antes de guardarla la probamos. Después no se vuelve a mostrar, ni siquiera a vos."}
    </Notice>
    <Notice tone="info" icon="fingerprint" isInline>
      Para guardarla te pedimos que confirmes que sos vos.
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
            maxLength={255}
            isInvalid={Boolean(refused)}
            placeholder="Pegala tal como te la dio el servicio"
            onInput={setValue}
            onEnter={save}
          />
        </Field>
        {refused && <ErrorText>{refused}</ErrorText>}
        <Notes isReplacing={isReplacing} />
      </div>
    </Overlay>
  );
};
