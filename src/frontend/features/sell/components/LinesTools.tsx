// CU-09
// «Lo que lleva»: the head of the lines, with how many there are.
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { GroupHead, Help, Toolbar, useViewport } from "@modules/ui-kit/client/ui/index";
import { useSell } from "../useSell";

export const LinesTools = (): JSX.Element => {
  const count = useSell().lines.value.length;
  const isPhone = useViewport().isPhone.value;
  return (
    <Toolbar count={count ? countText(count, "renglón", { many: "renglones" }) : ""}>
      <GroupHead as="span" isFlush>
        Lo que lleva
      </GroupHead>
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
    </Toolbar>
  );
};
