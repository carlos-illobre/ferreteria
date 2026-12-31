// RF-CO-08 RF-LP-02: what the other button of an anomaly opens.
import type { JSX } from "preact";
import { ConfirmDialog } from "@modules/ui-kit/client/ui/index";
import type { OtherWay } from "../useOtherWay";
import { ChooseProduct } from "./ChooseProduct";

export const OtherWayAsk = ({ way }: { way: OtherWay }): JSX.Element | null => {
  if (way.asking === "product") return <ChooseProduct onPick={way.onPick} onClose={way.onClose} />;
  if (way.asking === null) return null;
  return (
    <ConfirmDialog
      title="¿Descartar la planilla?"
      icon="trash-2"
      confirmLabel="Descartar la planilla"
      onClose={way.onClose}
      onConfirm={way.onDiscard}
    >
      Sale de Planillas y se borra el archivo. Para usarla después, hay que subirla de nuevo.
    </ConfirmDialog>
  );
};
