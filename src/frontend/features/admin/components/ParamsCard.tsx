// CU-02 RF-CF-02 RF-CF-03 RF-CF-04: every parameter in one card: the search, a section that folds for each module, and the
// bar that saves them all, in sight whatever the section (docs/ux/lineamientos.md «Dos niveles»).
import type { JSX } from "preact";
import { useEffect, useMemo } from "preact/hooks";
import { focusBox } from "@modules/ui-kit/client/ui/FormCheck/focusBox";
import { Card, HeadActions, MoreBelow, useViewport } from "@modules/ui-kit/client/ui/index";
import { useAdmin } from "../useAdmin";
import { createParamFolds } from "../paramFolds";
import { ParamSections } from "./ParamSections";
import { ParamsFind } from "./ParamsFind";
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
          Cada sección dice <b>cuánto vale hoy</b> lo que tiene adentro. Para cambiarlo, abrila o{" "}
          <b>escribí en el buscador</b> lo que buscás: «recargo», «redondeo».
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
  const admin = useAdmin();
  const folds = useMemo(() => createParamFolds(admin, location.search), [admin]);
  const isPhone = useViewport().isPhone.value;
  // The section a link opened, in sight.
  useEffect(
    () => document.querySelector("[data-params] details[open]")?.scrollIntoView({ block: "nearest" }),
    [],
  );
  const showWrong = (): void => {
    const box = folds.openWrong();
    // Once its section is drawn open.
    if (box) setTimeout(() => focusBox(box), 60);
  };
  return (
    <Card isPop isFill={!isPhone} class={styles.params}>
      <ParamsHelp />
      <ParamsFind query={folds.query.value} onSearch={folds.search} />
      <div class={isPhone ? styles.list : `${styles.list} ${styles.body}`} data-params>
        <ParamSections folds={folds} />
      </div>
      <MoreBelow />
      <SaveBar saveShortcut="admin.save" discardShortcut="admin.discard" onTry={showWrong} />
    </Card>
  );
};
