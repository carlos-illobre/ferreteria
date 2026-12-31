// CU-02 RF-CF-02 RF-CF-03 RF-CF-04: every parameter in one card, a section for each module, and the bar that saves them
// all, in sight whatever the section (docs/ux/lineamientos.md «Dos niveles»).
import type { JSX } from "preact";
import { Card, HeadActions, MoreBelow, useViewport } from "@modules/ui-kit/client/ui/index";
import { paramGroupsHere } from "../shownParamGroups";
import { canDo } from "@domain/Access/canDo";
import { useAdmin } from "../useAdmin";
import { ParamSection } from "./ParamSection";
import { PublicDataBlock } from "./PublicDataBlock";
import { SaveBar } from "./SaveBar";
import styles from "./ParamsCard.module.css";

const ParamsHelp = (): JSX.Element => (
  <HeadActions
    actions={[]}
    helpTitle="Los parámetros"
    helpLabel="Cómo funcionan los parámetros"
    helpWidth={360}
    help={
      <>
        <p>
          Acá están <b>todos los números</b> con los que trabaja la aplicación. Ninguno está fijo: si cambia
          la forma de trabajar, se cambia acá.
        </p>
        <p>
          Cuando un valor no es el que vino, al lado dice su <b>valor inicial</b>, por si querés volver atrás.
        </p>
        <p>
          Lo que cambiás queda resaltado hasta que tocás <b>Guardar cambios</b>, que guarda todo junto.
        </p>
      </>
    }
  />
);

export const ParamsCard = (): JSX.Element => {
  const { hasPublic } = useAdmin();
  const isPhone = useViewport().isPhone.value;
  return (
    <Card isPop isFill={!isPhone} class={styles.params}>
      <ParamsHelp />
      <div class={isPhone ? undefined : styles.body}>
        {paramGroupsHere
          .filter(({ permission }) => canDo(permission))
          .map((group) => (
            <ParamSection key={group.id} group={group} />
          ))}
        {hasPublic && <PublicDataBlock />}
      </div>
      <MoreBelow />
      <SaveBar saveShortcut="admin.save" discardShortcut="admin.discard" />
    </Card>
  );
};
