// CU-04 RF-LP-02 RF-LP-04
import type { JSX } from "preact";
import { Help } from "@modules/ui-kit/client/ui/index";
import type { SupplierList } from "@shared/lists/types";
import { listStageOf } from "../listStage";

const Rejected = (): JSX.Element => (
  <Help title="Rechazada">
    Dos lectores dicen que pueden leerla, y no se sabe cuál es el bueno. Quedó en Anomalías para que se
    resuelva ahí.
  </Help>
);

const NotRecognized = (): JSX.Element => (
  <Help title="No la reconoce">
    <p>El lector nuevo que se pidió no reconoce esta planilla.</p>
    <p>
      Sigue en Anomalías: desde ahí se <b>vuelve a pedir</b> o se descarta.
    </p>
  </Help>
);

// RF-LP-02, RF-LP-04: asked from Anomalías; when the parser is ready, the file is imported by itself.
const Pending = ({ isAsked }: { isAsked: boolean }): JSX.Element => (
  <Help title={isAsked ? "Lector pedido" : "Sin lector"}>
    <p>
      Esta planilla tiene un formato que Ferrebress <b>todavía no sabe leer</b>. Quedó guardada.
    </p>
    <p>
      {isAsked ? "Ya se pidió el lector nuevo" : "Desde Anomalías se pide el lector nuevo"} y, cuando esté, la
      planilla <b>se importa sola</b>.
    </p>
  </Help>
);

// A file no parser could take: why, behind its «?».
export const StateHelp = ({ list }: { list: SupplierList }): JSX.Element | null => {
  const stage = listStageOf(list);
  if (stage === "rejected") return <Rejected />;
  if (stage === "notRecognized") return <NotRecognized />;
  if (stage === "unasked" || stage === "waiting") return <Pending isAsked={stage === "waiting"} />;
  return null;
};
