// CU-15 CU-02 RF-RE-03
import type { JSX } from "preact";
import { useNavigate } from "@lib/motion/useNavigate";
import { Button, Fill, Help, Icon, useViewport } from "@lib/ui/index";
import styles from "./HeadActions.module.css";

// The categories are a parameter of Administración (CU-15 «Parámetros»): the header takes there
// (kit/frame.js data-dots-item: a plain button next to the title with its «?»; on the phone, a soft one).
export const HeadActions = (): JSX.Element => {
  const navigate = useNavigate();
  const isPhone = useViewport().isPhone.value;
  return (
    <Fill name="head-more">
      <Button
        variant={isPhone ? "soft" : "plain"}
        size="sm"
        class={isPhone ? styles.phone : styles.more}
        onClick={() => navigate("/admin")}
      >
        <Icon name="tags" size="s" />
        Cambiar las categorías
      </Button>
      {!isPhone && (
        <Help title="Qué hace cada una" width={360} label="Qué hace cada acción">
          <p>
            <b>Cambiar las categorías.</b> Abre Administración para agregar o cambiar las categorías de costos
            fijos.
          </p>
        </Help>
      )}
    </Fill>
  );
};
