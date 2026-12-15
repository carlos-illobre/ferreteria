// CU-10 RF-VE-05
import type { JSX } from "preact";
import { Button, DateField, Field, Help, Icon } from "@lib/ui/index";
import { today } from "@domain/mocks/today";
import type { Paper } from "../createPaper";
import { daysBefore } from "../daysBefore";
import { readPhoto } from "../paperActions";
import { useSales } from "../useSales";
import text from "./salesText.module.css";
import styles from "./PaperDialog.module.css";

const PaperHelp = (): JSX.Element => (
  <Help title="Ventas en papel">
    Para cargar juntas todas las ventas que se anotaron a mano en un día (por ejemplo, cuando se cortó
    internet). Con la foto de la hoja se leen todas; si no, se cargan a mano, una por renglón. Quedan marcadas
    «En papel» y anotadas en Anomalías como aviso.
  </Help>
);

// The day of the paper sales (up to N days back, RF-VE-05) and the photo of the notebook page.
export const PaperTop = ({ paper }: { paper: Paper }): JSX.Element => {
  const { data } = useSales();
  return (
    <div class={styles.top}>
      <div class={styles.day}>
        <Field label="Día" for="paper-day">
          <DateField
            id="paper-day"
            label="Día de las ventas"
            value={paper.date.value}
            today={today}
            min={daysBefore(today, data.paperDays)}
            max={today}
            onPick={(date) => (paper.date.value = date)}
          />
        </Field>
      </div>
      <Button variant="soft" onClick={() => void readPhoto(paper, data.customers)}>
        <Icon name="camera" size="s" />
        Sacarle una foto al cuaderno
      </Button>
      <span class={`${text.quieter} ${styles.note}`}>
        {`Hasta ${data.paperDays} días atrás · se respeta el precio anotado`}
        <PaperHelp />
      </span>
    </div>
  );
};
