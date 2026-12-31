// CU-02 RF-CF-02 RF-CF-03 RF-CF-04: every parameter in one card: the search, a section that folds for each module, and the
// bar that saves them all, in sight whatever the section (docs/ux/lineamientos.md «Dos niveles»).
import { Fragment, type JSX } from "preact";
import { useEffect, useMemo } from "preact/hooks";
import { focusBox } from "@modules/ui-kit/client/ui/FormCheck/focusBox";
import { Card, HeadActions, MoreBelow, useViewport } from "@modules/ui-kit/client/ui/index";
import { paramGroupsHere } from "../shownParamGroups";
import { canDo } from "@domain/Access/canDo";
import { useAdmin } from "../useAdmin";
import { otherPlaces } from "../otherPlaces";
import { createParamFolds, type ParamFolds } from "../paramFolds";
import { foundBlocks, isPublicDataFound } from "../paramSearch";
import { OtherPlaces } from "./OtherPlaces";
import { ParamSection, type ParamSectionProps } from "./ParamSection";
import { NothingFound, ParamsFind } from "./ParamsFind";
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

// What the search leaves of each section, only of those this person may change.
const foundGroups = (query: string): Pick<ParamSectionProps, "group" | "blocks">[] =>
  paramGroupsHere
    .filter(({ permission }) => canDo(permission))
    .map((group) => ({ group, blocks: foundBlocks(group, query) }))
    .filter(({ blocks }) => blocks.length);

const Sections = ({ folds }: { folds: ParamFolds }): JSX.Element => {
  const { hasPublic } = useAdmin();
  const query = folds.query.value;
  const found = foundGroups(query);
  const places = otherPlaces(query);
  const isPublicFound = hasPublic && isPublicDataFound(query);
  if (!(found.length + places.length + Number(isPublicFound)))
    return <NothingFound query={query} onSearch={folds.search} />;
  const foldOf = (id: string): Pick<ParamSectionProps, "isOpen" | "onToggle"> => ({
    isOpen: folds.isOpen(id),
    onToggle: (isOpen) => folds.toggle(id, isOpen),
  });
  return (
    <Fragment key={String(Boolean(query.trim()))}>
      {found.map(({ group, blocks }) => (
        <ParamSection key={group.id} group={group} blocks={blocks} {...foldOf(group.id)} />
      ))}
      {isPublicFound && <PublicDataBlock {...foldOf("public")} />}
      <OtherPlaces places={places} />
    </Fragment>
  );
};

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
        <Sections folds={folds} />
      </div>
      <MoreBelow />
      <SaveBar saveShortcut="admin.save" discardShortcut="admin.discard" onTry={showWrong} />
    </Card>
  );
};
