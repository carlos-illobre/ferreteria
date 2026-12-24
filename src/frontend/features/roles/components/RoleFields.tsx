// CU-19 RF-US-16 RF-US-26
import type { JSX } from "preact";
import { ErrorText, Field, Input } from "@modules/ui-kit/client/ui/index";
import { roleLimits } from "@shared/roles/roleLimits";
import { useRoles } from "../useRoles";
import styles from "./RoleEditor.module.css";

// RF-US-26: the field stops at its limit and says so.
const Left = ({ value, max }: { value: string; max: number }): JSX.Element | null => {
  const left = max - value.length;
  if (left > 10) return null;
  return <span class={styles.left}>{left ? `Quedan ${left} letras` : `Hasta ${max} letras`}</span>;
};

// The name (required, not repeated) and an optional description.
export const RoleFields = (): JSX.Element => {
  const store = useRoles();
  const { name, description } = store.draft.value;
  const problem = store.nameProblem.value;
  return (
    <div class={styles.fields}>
      <Field label="Nombre" for="role-name">
        <Input
          id="role-name"
          value={name}
          placeholder="Por ejemplo, Mostrador"
          maxLength={roleLimits.name}
          isInvalid={Boolean(problem)}
          hasFocus={store.draft.value.id === null}
          onInput={store.setName}
          onEnter={() => void store.save()}
        />
        {problem ? <ErrorText>{problem}</ErrorText> : <Left value={name} max={roleLimits.name} />}
      </Field>
      <Field label="Descripción" for="role-desc" isOptional>
        <Input
          id="role-desc"
          value={description}
          rows={2}
          placeholder="Para qué es, en una línea"
          maxLength={roleLimits.description}
          onInput={store.setDescription}
        />
        <Left value={description} max={roleLimits.description} />
      </Field>
    </div>
  );
};
