// RF-LP-02 RF-CF-16 RF-US-29 (S3 SRV-2, ADR-0049 §3.5): loading or changing the GitHub project the requests' key works
// on. It is no secret: typed in the open and shown as it is. The server tests it with the key in use before keeping
// it; if the test fails, it says why (the same words as for the key) and keeps the one there was.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { is } from "valibot";
import {
  Button,
  ErrorText,
  Field,
  Input,
  Notice,
  Overlay,
  OverlayFoot,
} from "@modules/ui-kit/client/ui/index";
import { issuesRepoSchema } from "@shared/admin/schemas";
import { textLimits } from "@shared/bounds/textLimits";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SecretDialogs.module.css";

export interface IssuesRepoDialogProps {
  repo: string | null;
  isSaving: boolean;
  // Why the last try was not saved.
  refused: string | null;
  onSave: (repo: string) => void;
  onClose: () => void;
}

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

interface RepoFieldProps {
  typed: string;
  isValid: boolean;
  refused: string | null;
  onInput: (typed: string) => void;
  onEnter: () => void;
}

const RepoField = (props: RepoFieldProps): JSX.Element => {
  // Typed and not dueño/nombre.
  const isWrong = props.typed.trim() !== "" && !props.isValid;
  return (
    <>
      <Field label="El proyecto" for="issues-repo">
        <Input
          id="issues-repo"
          value={props.typed}
          hasFocus
          isInvalid={isWrong || Boolean(props.refused)}
          placeholder="dueño/nombre"
          maxLength={textLimits.publicValue}
          onInput={props.onInput}
          onEnter={props.onEnter}
        />
      </Field>
      {isWrong && <ErrorText>Tiene que ser dueño/nombre, como ferreteria/pedidos</ErrorText>}
      {props.refused && <ErrorText>{props.refused}</ErrorText>}
    </>
  );
};

export const IssuesRepoDialog = (props: IssuesRepoDialogProps): JSX.Element => {
  const [typed, setTyped] = useState(props.repo ?? "");
  const repo = typed.trim();
  const isValid = is(issuesRepoSchema, repo);
  const canSave = isValid && repo !== props.repo && !props.isSaving;
  const save = (): void => {
    if (canSave) props.onSave(repo);
  };
  return (
    <Overlay
      title={`${props.repo ? "Cambiar" : "Cargar"} el proyecto de GitHub`}
      icon="external-link"
      isIconDesktopOnly
      foot={<Foot canSave={canSave} isSaving={props.isSaving} onSave={save} onClose={props.onClose} />}
      width={480}
      onClose={props.onClose}
    >
      <div class={styles.body}>
        <p class={text.body}>Donde la clave de GitHub anota los pedidos de lector de planillas nuevas.</p>
        <RepoField
          typed={typed}
          isValid={isValid}
          refused={props.refused}
          onInput={setTyped}
          onEnter={save}
        />
        <Notice tone="info" icon="shield-check" isInline>
          Si ya hay una clave, antes de guardarlo probamos que pueda anotar pedidos ahí. Todos los que ven
          esta pantalla se enteran del cambio.
        </Notice>
      </div>
    </Overlay>
  );
};
