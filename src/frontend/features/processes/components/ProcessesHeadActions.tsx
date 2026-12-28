// CU-22 RF-PN-01 RF-PN-12: «Nuevo diagrama» among the header's buttons, with a «?» on what a diagram is; without
// «Cambiar procesos» only the «?». With none yet, the invitation has it instead.
import type { JSX } from "preact";
import { HeadActions } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { useProcesses } from "../useProcesses";

export const ProcessesHeadActions = (): JSX.Element => {
  const store = useProcesses();
  const actions =
    canDo("processes.edit") && store.diagrams.value.length > 0
      ? [
          {
            label: "Nuevo diagrama",
            icon: "plus" as const,
            shortcut: "processes.new",
            isMain: true,
            onClick: () => (store.layer.value = "new"),
          },
        ]
      : [];
  return (
    <HeadActions
      actions={actions}
      helpTitle="Los procesos"
      helpLabel="Qué son los procesos"
      helpWidth={380}
      help={
        <>
          <p>
            Un <b>diagrama</b> muestra cómo se hace algo en el negocio, paso por paso: quién lo hace, qué se
            decide y dónde termina.
          </p>
          <p>
            Se dibujan con la forma estándar <b>BPMN</b>, así se pueden abrir en otros programas y traer de
            ellos.
          </p>
          <p>Cada vez que se guarda queda una versión; las anteriores se ven en «Versiones».</p>
        </>
      }
    />
  );
};
