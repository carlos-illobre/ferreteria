// RF-LP-02 RF-CF-16 RF-US-29 (S3 SRV-2, ADR-0049 §3.5): loading or changing the GitHub project the requests' key works
// on. It is no secret: typed in the open and shown as it is. The server tests it with the key in use before keeping
// it; if the test fails, it says why (the same words as for the key) and keeps the one there was.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ErrorText, Field, FormDialog, Input, Notice } from "@modules/ui-kit/client/ui/index";
import { textLimits } from "@shared/bounds/textLimits";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { repoProblems, secretBoxes } from "../secretProblems";
import { testAndSave } from "../testAndSave";
import styles from "./SecretDialogs.module.css";

export interface IssuesRepoDialogProps {
  repo: string | null;
  isSaving: boolean;
  // Why the last try was not saved.
  refused: string | null;
  onSave: (repo: string) => void;
  onClose: () => void;
}

interface RepoFieldProps {
  typed: string;
  refused: string | null;
  onInput: (typed: string) => void;
  onEnter: () => void;
}

const RepoField = (props: RepoFieldProps): JSX.Element => (
  <>
    <Field label="El proyecto" for={secretBoxes.repo}>
      <Input
        id={secretBoxes.repo}
        value={props.typed}
        hasFocus
        isInvalid={Boolean(props.refused)}
        placeholder="dueño/nombre"
        maxLength={textLimits.publicValue}
        onInput={props.onInput}
        onEnter={props.onEnter}
      />
    </Field>
    {props.refused && <ErrorText>{props.refused}</ErrorText>}
  </>
);

export const IssuesRepoDialog = (props: IssuesRepoDialogProps): JSX.Element => {
  const [typed, setTyped] = useState(props.repo ?? "");
  const save = (): void => props.onSave(typed.trim());
  return (
    <FormDialog
      title={`${props.repo ? "Cambiar" : "Cargar"} el proyecto de GitHub`}
      icon="external-link"
      isIconDesktopOnly
      {...testAndSave(props.isSaving)}
      problems={repoProblems(typed, props.repo)}
      onSave={save}
      width={480}
      onClose={props.onClose}
    >
      <div class={styles.body}>
        <p class={text.body}>Donde la clave de GitHub anota los pedidos de lector de planillas nuevas.</p>
        <RepoField typed={typed} refused={props.refused} onInput={setTyped} onEnter={save} />
        <Notice tone="info" icon="shield-check" isInline>
          Si ya hay una clave, antes de guardarlo probamos que pueda anotar pedidos ahí. Todos los que ven
          esta pantalla se enteran del cambio.
        </Notice>
      </div>
    </FormDialog>
  );
};
