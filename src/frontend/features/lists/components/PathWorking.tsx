// CU-04 RF-LP-02 RF-LP-21: «Recibida, la estamos procesando»: how long, that one may go on with something else, and what comes next. Its card in Planillas
// and its own screen.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Card, CardBody, ForeignText, Notice } from "@modules/ui-kit/client/ui/index";
import { usePath } from "../usePath";
import styles from "./Path.module.css";

const next = [
  "Te preguntamos lo que no esté claro",
  "Con la última respuesta, se importa sola",
  "Recién ahí cambian los precios",
];

export interface WorkingTextProps {
  file: string;
  isFirstTime: boolean;
}

export const WorkingText = ({ file, isFirstTime }: WorkingTextProps): JSX.Element => (
  <>
    <h2 class={styles.ask}>Recibida, la estamos procesando</h2>
    <Notice tone="info" icon="file-spreadsheet" isInline iconSize="m">
      <b>
        <ForeignText>{file}</ForeignText>
      </b>
    </Notice>
    <p class={text.body}>
      {isFirstTime
        ? "Es la primera vez que vemos una lista así. Aprender a leerla lleva unos minutos."
        : "Lleva unos minutos."}
    </p>
    <p class={text.body}>
      <b>Podés seguir con otra cosa.</b> Te avisamos si hay algo para contestar y cuando esté lista.
    </p>
    <ol class={styles.next}>
      {next.map((step, at) => (
        <li key={step}>
          <b>{at + 1}</b>
          <span class={text.row}>{step}</span>
        </li>
      ))}
    </ol>
  </>
);

export const PathWorking = (): JSX.Element | null => {
  const { file, step } = usePath().path.value;
  if (step.kind !== "processing" && step.kind !== "queued") return null;
  return (
    <Card class={styles.narrow}>
      <CardBody gap="s4">
        <WorkingText file={file} isFirstTime={step.isFirstTime} />
      </CardBody>
    </Card>
  );
};
