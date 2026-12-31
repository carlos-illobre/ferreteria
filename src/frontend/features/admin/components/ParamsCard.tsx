// CU-02 RF-CF-02 RF-CF-03 RF-CF-04: every parameter in one card: the search, a section that folds for each module, and the
// bar that saves them all, in sight whatever the section (docs/ux/lineamientos.md «Dos niveles»).
import { Fragment, type JSX } from "preact";
import { Card, HeadActions, MoreBelow, useViewport } from "@modules/ui-kit/client/ui/index";
import { paramGroupsHere } from "../shownParamGroups";
import { canDo } from "@domain/Access/canDo";
import { useAdmin } from "../useAdmin";
import { otherWords } from "../paramLooks";
import { foundBlocks, isFound } from "../paramSearch";
import { useParamFolds, type ParamFolds } from "../useParamFolds";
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

const publicText = "Datos públicos Se ven fuera de la aplicación";

const Sections = ({ folds }: { folds: ParamFolds }): JSX.Element => {
  const { hasPublic } = useAdmin();
  const { query } = folds;
  const isSearching = Boolean(query.trim());
  // Found, it is open, and folding it there is not remembered.
  const foldOf = (id: string): Pick<ParamSectionProps, "isOpen" | "onToggle"> => ({
    isOpen: isSearching || folds.isOpen(id),
    onToggle: (isOpen) => !isSearching && folds.toggle(id, isOpen),
  });
  const found = paramGroupsHere
    .filter(({ permission }) => canDo(permission))
    .map((group) => ({ group, blocks: foundBlocks(group, query) }))
    .filter(({ blocks }) => blocks.length);
  const isPublicFound = hasPublic && isFound(`${publicText} ${otherWords["public"]}`, query);
  if (!found.length && !isPublicFound) return <NothingFound query={query} onSearch={folds.search} />;
  return (
    <Fragment key={String(isSearching)}>
      {found.map(({ group, blocks }) => (
        <ParamSection key={group.id} group={group} blocks={blocks} {...foldOf(group.id)} />
      ))}
      {isPublicFound && <PublicDataBlock {...foldOf("public")} />}
    </Fragment>
  );
};

export const ParamsCard = (): JSX.Element => {
  const folds = useParamFolds();
  const isPhone = useViewport().isPhone.value;
  return (
    <Card isPop isFill={!isPhone} class={styles.params}>
      <ParamsHelp />
      <ParamsFind query={folds.query} onSearch={folds.search} />
      <div class={isPhone ? styles.list : `${styles.list} ${styles.body}`} data-params>
        <Sections folds={folds} />
      </div>
      <MoreBelow />
      <SaveBar saveShortcut="admin.save" discardShortcut="admin.discard" onTry={folds.showWrong} />
    </Card>
  );
};
