// RF-EM-04: the small bar over the picture: what to draw with, the steps back, and the two ways out.
import type { JSX } from "preact";
import { Button } from "../Button/Button";
import type { IconName } from "../Icon/Icon";
import { Segmented } from "../Segmented/Segmented";
import { useViewport } from "../useViewport/useViewport";
import type { Marking } from "./createMarking";
import type { MarkTool } from "./markGestures";
import styles from "./MarkPicture.module.css";

export interface MarkBarProps {
  marking: Marking;
  canUndo: boolean;
  isBusy: boolean;
  onDone: () => void;
  onCancel: () => void;
}

const tools: { value: MarkTool; label: string; icon: IconName }[] = [
  { value: "line", label: "Marcar", icon: "pencil" },
  { value: "arrow", label: "Flecha", icon: "arrow-right" },
  { value: "text", label: "Texto", icon: "text-cursor-input" },
];

interface StepProps {
  name: string;
  icon: IconName;
  offWhy: string | null;
  onClick: () => void;
}

// On the phone, only its icon.
const Step = ({ name, icon, offWhy, onClick }: StepProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  return (
    <Button variant="soft" icon={icon} isIcon={isPhone} label={name} offWhy={offWhy} onClick={onClick}>
      {!isPhone && name}
    </Button>
  );
};

export const MarkBar = ({ marking, canUndo, isBusy, onDone, onCancel }: MarkBarProps): JSX.Element => {
  const hasMarks = marking.shown.value.length > 0;
  return (
    <div class={styles.bar}>
      <Segmented
        class={styles.tools}
        options={tools}
        value={marking.tool.value}
        label="Con qué marcar"
        onChange={marking.choose}
      />
      <Step
        name="Deshacer"
        icon="undo-2"
        offWhy={canUndo ? null : "No hay nada para deshacer."}
        onClick={marking.undo}
      />
      <Step
        name="Borrar todo"
        icon="eraser"
        offWhy={hasMarks ? null : "No hay ninguna marca."}
        onClick={marking.clear}
      />
      <Button class={styles.cancel} data-cancel onClick={onCancel}>
        Cancelar
      </Button>
      <Button
        class={styles.done}
        variant="primary"
        icon="check"
        data-shortcut="window.main"
        isBusy={isBusy}
        onClick={onDone}
      >
        Listo
      </Button>
    </div>
  );
};
