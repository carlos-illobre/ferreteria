// CU-10 RF-VE-05 RF-GE-08
import type { JSX } from "preact";
import { DateField, Field, FilePick, Help, Icon } from "@modules/ui-kit/client/ui/index";
import { addDays } from "@modules/es-ar/shared/addDays";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { SpendNear } from "@domain/ReceiptUpload/SpendNear";
import type { Paper } from "../createPaper";
import { readPhoto } from "../paperReading";
import { useSales } from "../useSales";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { isUnread } from "@domain/ReceiptUpload/aiSpend";
import styles from "./PaperDialog.module.css";

const PaperHelp = (): JSX.Element => (
  <Help title="Ventas en papel">
    Para cargar juntas todas las ventas que se anotaron a mano en un día (por ejemplo, cuando se cortó
    internet).{" "}
    {isUnread()
      ? "Se cargan a mano, una por renglón, mirando la foto de la hoja si la hay."
      : "Con la foto de la hoja se leen todas; si no, se cargan a mano, una por renglón."}{" "}
    Quedan marcadas «En papel» y anotadas en Anomalías como aviso.
  </Help>
);

export interface PaperTopProps {
  paper: Paper;
  // Nothing noted yet: the photo is what to do first, and the main button.
  isEmpty: boolean;
}

// The day of the paper sales (up to N days back, RF-VE-05) and the photo of the notebook page.
export const PaperTop = ({ paper, isEmpty }: PaperTopProps): JSX.Element => {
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
        <FilePick
          accept="image/*"
          isCamera
          variant={isEmpty ? "primary" : "soft"}
          size="md"
          onFile={(file) => void readPhoto(paper, data.customers, file)}
        >
          <Icon name="camera" size="s" />
          Sacarle una foto al cuaderno
        </FilePick>
      )}
      <SpendNear class={styles.near} />
      <span class={`${text.quieter} ${styles.note}`}>
        {`Hasta ${data.paperDays} días atrás · se respeta el precio anotado`}
        <PaperHelp />
      </span>
    </div>
  );
};
