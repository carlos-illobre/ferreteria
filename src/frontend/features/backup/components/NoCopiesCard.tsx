// CU-20 RF-CF-23 S7 UI-7: an installation without copies says why, and offers nothing: preproduction, whose data is
// replaced by the next copy of production, or a server where they were not configured.
import type { JSX } from "preact";
import { Card, Empty } from "@modules/ui-kit/client/ui/index";
import { useBackup } from "../useBackup";

const texts = {
  noCopies: {
    title: "Este ambiente no hace copias: sus datos se descartan.",
    detail:
      "Se reemplazan con la próxima copia de producción, que se trae solo por la terminal del servidor.",
  },
  unconfigured: {
    title: "Las copias no están configuradas en el servidor.",
    detail: "Hay que hacerlo por la terminal.",
  },
};

export const NoCopiesCard = (): JSX.Element => {
  const text = texts[useBackup().data.value.connection === "noCopies" ? "noCopies" : "unconfigured"];
  return (
    <Card isPop>
      <Empty icon="cloud-off" title={text.title}>
        <p>{text.detail}</p>
      </Empty>
    </Card>
  );
};
