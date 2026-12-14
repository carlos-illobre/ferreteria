import type { JSX } from "preact";
import { Help, useViewport } from "@lib/ui/index";
import { useSell } from "../useSell";
import text from "./sellText.module.css";
import styles from "./LinesTools.module.css";

// «Lo que lleva»: the head of the lines, with how many there are.
export const LinesTools = (): JSX.Element => {
  const count = useSell().lines.value.length;
  const isPhone = useViewport().isPhone.value;
  return (
    <div class={styles.tools}>
      <span class={text.groupHead}>Lo que lleva</span>
      {!isPhone && (
        <Help title="Los renglones" width={360}>
          <p>
            <b>Cantidad:</b> con + y −. Los que se venden por metro, kilo o litro van con el paso que se fijó
            en Administración (0,5 m, 0,1 kg, 0,5 l).
          </p>
          <p>
            <b>%:</b> cuánto ganás sobre el costo. Lo que elijas queda recordado para ese producto.
          </p>
          <p>
            <b>Precio:</b> tocalo para escribir uno a mano. Si se aleja mucho del sugerido, queda anotado en{" "}
            <b>Anomalías</b> para revisarlo.
          </p>
          <p>
            Un producto <b>sin stock</b> o <b>sin contar</b> se vende igual.
          </p>
        </Help>
      )}
      <span class={`${text.quiet} ${styles.count}`}>{count ? `${count} renglones` : ""}</span>
    </div>
  );
};
