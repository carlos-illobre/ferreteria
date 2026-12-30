// CU-19 RF-US-16 RF-US-22 RF-US-25 RF-GE-13
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Button, useViewport } from "@modules/ui-kit/client/ui/index";
import { DiscardButton } from "@domain/DiscardButton/DiscardButton";
import type { Role } from "@shared/roles/types";
import { canEditRole } from "../canEditRole";
import { firstOpen } from "../createRoles";
import { useRoles } from "../useRoles";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./RoleEditor.module.css";

const Note = (): JSX.Element => {
  const store = useRoles();
  const people = store.opened.value?.people ?? 0;
  const note = store.isDirty.value
    ? "Cambios sin guardar"
    : people
      ? `Lo tienen ${countText(people, "persona")}`
      : "Nadie lo tiene";
  return <span class={`${text.quiet} ${text.grow}`}>{note}</span>;
};

// RF-GE-14: why a button can do nothing yet.
const stops = { save: "No hay cambios para guardar.", discard: "No hay cambios para descartar." };

// A new role: leave it or make it.
const NewFoot = (): JSX.Element => {
  const store = useRoles();
  const leave = (): void => {
    store.open(firstOpen(store.roles.value));
    store.isPageOpen.value = false;
  };
  return (
    <div class={styles.foot}>
      <span class={text.grow} />
      <DiscardButton variant="plain" hasChanges={store.isDirty.value} onDiscard={leave}>
        Cancelar
      </DiscardButton>
      <Button
        variant="primary"
        icon="plus"
        isBusy={store.isSaving.value}
        data-shortcut="roles.save"
        onClick={() => void store.save()}
      >
        Crear el rol
      </Button>
    </div>
  );
};

// The phone: small «Borrar» and «Descartar», «Guardar» across the rest.
const PhoneFoot = ({ role }: { role: Role }): JSX.Element => {
  const store = useRoles();
  const isDirty = store.isDirty.value;
  return (
    <div class={styles.foot}>
      {!role.fixed && (
        <Button variant="danger" icon="trash-2" isIcon label="Borrar el rol" onClick={store.askDelete} />
      )}
      <DiscardButton
        variant="plain"
        isIcon
        icon="rotate-ccw"
        label="Descartar los cambios"
        class={styles.apart}
        offWhy={isDirty ? null : stops.discard}
        hasChanges={isDirty}
        onDiscard={store.discard}
      />
      <Button
        variant="primary"
        offWhy={isDirty ? null : stops.save}
        isBusy={store.isSaving.value}
        class={styles.grow}
        onClick={() => void store.save()}
      >
        Guardar
      </Button>
    </div>
  );
};

const DesktopFoot = ({ role }: { role: Role }): JSX.Element => {
  const store = useRoles();
  const isDirty = store.isDirty.value;
  return (
    <div class={styles.foot}>
      {!role.fixed && (
        <Button variant="danger" icon="trash-2" data-shortcut="roles.delete" onClick={store.askDelete}>
          Borrar
        </Button>
      )}
      <Note />
      <DiscardButton
        variant="plain"
        offWhy={isDirty ? null : stops.discard}
        data-shortcut="roles.discard"
        hasChanges={isDirty}
        onDiscard={store.discard}
      >
        Descartar
      </DiscardButton>
      <Button
        variant="primary"
        offWhy={isDirty ? null : stops.save}
        isBusy={store.isSaving.value}
        data-shortcut="roles.save"
        onClick={() => void store.save()}
      >
        Guardar cambios
      </Button>
    </div>
  );
};

// The open role: delete it (not a fixed one), discard what changed or save it; one the person may not change (the
// SuperAdministrador, for everyone), nothing.
export const RoleFoot = (): JSX.Element | null => {
  const role = useRoles().opened.value;
  const isPhone = useViewport().isPhone.value;
  if (!role) return <NewFoot />;
  if (!canEditRole(role)) return null;
  return isPhone ? <PhoneFoot role={role} /> : <DesktopFoot role={role} />;
};
