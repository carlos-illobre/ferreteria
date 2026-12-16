// CU-10 RF-VE-05 RF-GE-08
import type { JSX } from "preact";
import { Button, DateField, Field, Help } from "@lib/ui/index";
import { addDays } from "@shared/dates/addDays";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { SpendNear } from "@domain/ReceiptUpload/SpendNear";
import type { Paper } from "../createPaper";
import { readPhoto } from "../paperActions";
import { useSales } from "../useSales";
import text from "@lib/theme/text.module.css";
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
            today={data.today}
            min={addDays(data.today, -data.paperDays)}
            max={data.today}
            onPick={(date) => (paper.date.value = date)}
          />
        </Field>
      </div>
      {aiSpend.value !== "over" && (
        <Button variant="soft" icon="camera" onClick={() => void readPhoto(paper, data.customers)}>
          Sacarle una foto al cuaderno
        </Button>
      )}
      <SpendNear class={styles.near} />
      <span class={`${text.quieter} ${styles.note}`}>
        {`Hasta ${data.paperDays} días atrás · se respeta el precio anotado`}
        <PaperHelp />
      </span>
    </div>
  );
};
