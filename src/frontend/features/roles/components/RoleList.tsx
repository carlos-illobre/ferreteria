// CU-19 RF-US-17 RF-US-22 RF-US-26
import type { JSX } from "preact";
import { Button, Empty, List, Notice, useViewport } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { roleLimits } from "@shared/roles/roleLimits";
import { useRoles } from "../useRoles";
import { RoleItem } from "./RoleItem";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./RoleList.module.css";

// Only the two fixed roles: an invitation to make the first one of the business.
const FirstRole = (): JSX.Element => {
  const store = useRoles();
  const isPhone = useViewport().isPhone.value;
  return (
    <Empty icon="key-round" title="Todavía no hay roles del negocio" class={styles.first}>
      <p class={text.quiet}>
        Armá uno por cada tarea, por ejemplo «Mostrador» para vender y cobrar, y dáselo a cada persona en
        Administración, pestaña General.
      </p>
      {!isPhone && (
        <Button variant="soft" icon="plus" data-shortcut="roles.new" onClick={store.startNew}>
          Crear el primer rol
        </Button>
      )}
    </Empty>
  );
};

// RF-US-26: at the limit «Nuevo rol» goes away and the list says why (to whoever may make one, RF-US-22).
export const AtMaxNotice = (): JSX.Element | null =>
  useRoles().isAtMax.value && canDo("roles.manage") ? (
    <Notice tone="urgent" icon="circle-alert" isInline>
      {`Llegaste al máximo de ${roleLimits.roles} roles: borrá uno que no se use.`}
    </Notice>
  ) : null;

// Every role, the fixed ones first; on the computer the open one is marked, on the phone each opens its page. With
// only the fixed ones, whoever may make roles is invited to make the first.
export const RoleList = ({ class: className }: { class?: string | undefined }): JSX.Element => {
  const store = useRoles();
  const isPhone = useViewport().isPhone.value;
  const listed = store.listed.value;
  const isOnlyFixed = listed.every((role) => role.fixed);
  const open = (id: string): void => {
    store.choose(id);
    if (isPhone) store.isPageOpen.value = true;
  };
  return (
    <>
      <List class={`${className ?? ""} ${isOnlyFixed ? styles.short : ""}`}>
        {listed.map((role) => (
          <RoleItem
            key={role.id}
            role={role}
            isOpen={!isPhone && role.id === store.openId.value}
            hasChevron={isPhone}
            onOpen={() => open(role.id)}
          />
        ))}
      </List>
      {isOnlyFixed && canDo("roles.manage") && <FirstRole />}
    </>
  );
};
