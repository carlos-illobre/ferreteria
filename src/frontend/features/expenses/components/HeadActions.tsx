// CU-15 CU-02 RF-RE-03
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import { Button, Fill, Help, Icon, useViewport, ViewSwitch, type StoredView } from "@lib/ui/index";
import styles from "./HeadActions.module.css";

const CategoriesHelp = (): JSX.Element => (
  <Help title="Qué hace cada una" width={360} label="Qué hace cada acción">
    <p>
      <b>Cambiar las categorías.</b> Abre Administración para agregar o cambiar las categorías de costos
      fijos.
    </p>
  </Help>
);

// The categories are a parameter of Administración (CU-15 «Parámetros»): the header takes there
// (kit/frame.js data-dots-item: a plain button next to the title with its «?»; on the phone, a soft one).
// «Lista | Tablero» goes first among the header's buttons; on the phone, at the end of that row (fb.js).
export const HeadActions = ({ view, setView }: StoredView): JSX.Element => {
  const navigate = useNavigate();
  const isPhone = useViewport().isPhone.value;
  const categories = (
    <Button
      variant={isPhone ? "soft" : "plain"}
      size="sm"
      class={isPhone ? styles.phone : styles.more}
      onClick={() => navigate("/admin")}
    >
      <Icon name="tags" size="s" />
      Cambiar las categorías
    </Button>
  );
  const views = <ViewSwitch value={view} onChange={setView} class={isPhone ? styles.inMore : undefined} />;
  if (isPhone)
    return (
      <Fill name="head-more">
        {categories}
        {views}
      </Fill>
    );
  return (
    <>
      <Fill name="head-more">
        {categories}
        <CategoriesHelp />
      </Fill>
      <Fill name="head-actions">{views}</Fill>
    </>
  );
};
