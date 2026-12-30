// CU-22 RF-PN-01 RF-PN-13: «Nuevo diagrama» and «Actualizar los datos»: the name (up to 80 letters, not repeated) and, if
// wanted, what it is about (up to 300). Changing them leaves the drawing as it is.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { diagramDescriptionMax, diagramNameMax, shownText } from "@modules/bpmn/shared/diagramSchemas";
import { ErrorText, Field, FormDialog, Input, Stack } from "@modules/ui-kit/client/ui/index";
import type { NewDiagram } from "@shared/processes/types";
import type { ProcessesStore } from "../ProcessesContext";
import { useProcesses } from "../useProcesses";

const words = {
  new: {
    title: "Nuevo diagrama",
    subtitle: "Se abre con el evento de inicio, listo para dibujar",
    send: "Crear el diagrama",
  },
  rename: { title: "Actualizar los datos", subtitle: "El dibujo no cambia", send: "Guardar" },
} as const;

const NameField = ({
  value,
  onInput,
  onEnter,
}: {
  value: string;
  onInput: (value: string) => void;
  onEnter: () => void;
}): JSX.Element => {
  const store = useProcesses();
  const problem = store.nameProblem.value;
  return (
    <Field label="Nombre" for="diagram-name">
      <Input
        id="diagram-name"
        value={value}
        label="Nombre"
        placeholder="Por ejemplo, Venta en el mostrador"
        maxLength={diagramNameMax}
        isInvalid={Boolean(problem)}
        hasFocus
        onInput={(typed) => {
          onInput(shownText(typed));
          store.nameProblem.value = null;
        }}
        onEnter={onEnter}
      />
      {problem && <ErrorText>{problem}</ErrorText>}
    </Field>
  );
};

const DescriptionField = ({
  value,
  onInput,
}: {
  value: string;
  onInput: (value: string) => void;
}): JSX.Element => (
  <Field label="Descripción" isOptional>
    <Input
      value={value}
      label="Descripción"
      placeholder="De qué se trata el proceso"
      rows={3}
      maxLength={diagramDescriptionMax}
      onInput={(typed) => onInput(shownText(typed, { keepsLines: true }))}
    />
  </Field>
);

// What the form starts with: empty for a new one, the open diagram's for a rename.
const useDraft = (isNew: boolean): [NewDiagram, (draft: NewDiagram) => void] => {
  const opened = useProcesses().opened.value;
  const start =
    isNew || !opened ? { name: "", description: "" } : { name: opened.name, description: opened.description };
  return useState<NewDiagram>(start);
};

const closeForm = (store: ProcessesStore): void => {
  store.layer.value = null;
  store.nameProblem.value = null;
};

const Form = ({ isNew }: { isNew: boolean }): JSX.Element => {
  const store = useProcesses();
  const [draft, setDraft] = useDraft(isNew);
  const said = words[isNew ? "new" : "rename"];
  const trimmed = { name: draft.name.trim(), description: draft.description.trim() };
  const send = (): void => void (isNew ? store.create(trimmed) : store.rename(trimmed));
  return (
    <FormDialog
      title={said.title}
      subtitle={said.subtitle}
      icon="workflow"
      isIconDesktopOnly
      width={480}
      saveText={said.send}
      saveLook={{ variant: "primary", icon: "check", isBusy: store.isSaving.value }}
      problems={trimmed.name ? [] : [{ id: "diagram-name", name: "el nombre" }]}
      onSave={send}
      onClose={() => closeForm(store)}
    >
      <Stack>
        <NameField value={draft.name} onInput={(name) => setDraft({ ...draft, name })} onEnter={send} />
        <DescriptionField
          value={draft.description}
          onInput={(description) => setDraft({ ...draft, description })}
        />
      </Stack>
    </FormDialog>
  );
};

export const DiagramForm = (): JSX.Element | null => {
  const layer = useProcesses().layer.value;
  if (layer !== "new" && layer !== "rename") return null;
  return <Form key={layer} isNew={layer === "new"} />;
};
