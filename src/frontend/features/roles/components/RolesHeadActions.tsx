// CU-19 RF-US-16 RF-US-22 RF-US-26
import type { JSX } from "preact";
import { HeadActions, type HeadAction } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useRoles } from "../useRoles";

// «Nuevo rol» among the header's buttons, with a «?» on how roles work; at the limit it goes away (RF-US-26), and
// without «Roles» it is not drawn (RF-US-22).
export const RolesHeadActions = (): JSX.Element | null => {
  const store = useRoles();
  if (store.isAtMax.value || !canDo("roles.manage")) return null;
  // One strong button at a time: with something to save, or a new role on its way, that one's.
  const isStrong = !store.isDirty.value && store.opened.value !== null;
  const startNew: HeadAction = {
    ...{ label: "Nuevo rol", icon: "plus", shortcut: "roles.new", onClick: store.startNew },
    ...{ isMain: true, isStrong },
  };
  return (
    <HeadActions
      actions={[startNew]}
      helpTitle="Los roles"
      helpLabel="Cómo funcionan los roles"
      helpWidth={360}
      help={
        <>
          <p>
            Un <b>rol</b> es un grupo de permisos con un nombre, por ejemplo «Mostrador». Cada persona hace lo
            que permiten sus roles; se los das al abrir el rol, en <b>Quiénes lo tienen</b>, o en
            <b>Administración</b>, pestaña <b>Usuarios</b>.
          </p>
          <p>Al marcar un permiso se marcan solos los que necesita.</p>
          <p>
            <b>SuperAdministrador</b> y <b>Administrador</b> son del sistema: no se borran.
          </p>
        </>
      }
    />
  );
};
