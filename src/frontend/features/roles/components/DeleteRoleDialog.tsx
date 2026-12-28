// CU-19 RF-US-25 RF-US-27
import type { JSX } from "preact";
import { Button, Overlay, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import { useRoles } from "../useRoles";
import text from "@modules/ui-kit/client/theme/text.module.css";

// RF-US-25: how many people lose it, said before.
const whoLoses = (people: number): string => {
  if (!people) return "Nadie tiene este rol.";
  return people === 1
    ? "1 persona tiene este rol: lo pierde."
    : `${people} personas tienen este rol: lo pierden.`;
};

export const DeleteRoleDialog = (): JSX.Element | null => {
  const store = useRoles();
  const role = store.deleting.value;
  if (!role) return null;
  const close = (): void => {
    store.deleting.value = null;
  };
  const foot = (
    <OverlayFoot back={{ onClick: close }}>
      <Button
        data-shortcut="window.main"
        data-shortcut-ask
        variant="dangerStrong"
        icon="trash-2"
        isBusy={store.isSaving.value}
        onClick={() => void store.confirmDelete()}
      >
        Borrar el rol
      </Button>
    </OverlayFoot>
  );
  return (
    <Overlay
      title={`Borrar el rol «${role.name}»`}
      icon="trash-2"
      isIconDesktopOnly
      foot={foot}
      width={440}
      onClose={close}
    >
      <p class={text.body}>{whoLoses(role.people)}</p>
    </Overlay>
  );
};
