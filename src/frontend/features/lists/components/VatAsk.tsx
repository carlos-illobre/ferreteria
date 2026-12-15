// CU-04 RF-LP-05 RF-LP-06
import type { JSX } from "preact";
import { Button, Disclosure, Facts, Help, Icon, Notice, Segmented } from "@lib/ui/index";
import { formatThousands } from "@lib/format/formatThousands";
import { useLists } from "../useLists";
import text from "./listsText.module.css";
import styles from "./SummarySide.module.css";

const answers = [
  { value: "with" as const, label: "Con IVA" },
  { value: "without" as const, label: "Sin IVA" },
];

// The previous answer comes marked: if it is the same, the user only confirms (RF-LP-06).
export const VatChoice = (): JSX.Element => {
  const lists = useLists();
  return (
    <Segmented
      label="¿Incluye IVA?"
      options={answers}
      value={lists.hasVat.value ? "with" : "without"}
      isBlock
      onChange={(answer) => (lists.hasVat.value = answer === "with")}
    />
  );
};

const Question = (): JSX.Element => (
  <div class={styles.vat}>
    <div class={styles.row}>
      <span class={text.row}>¿Los precios de esta planilla incluyen IVA?</span>
      <Help title="Por qué pregunta">
        <p>Esta planilla no dice si los precios incluyen IVA.</p>
        <p>
          Te mostramos marcada la respuesta de la vez anterior: si es la misma, solo confirmá. Si la cambiás,
          queda anotado en Anomalías para revisar.
        </p>
      </Help>
    </div>
    <VatChoice />
    <span class={text.quieter}>{useLists().data.vatQuestion.previousNote}</span>
  </div>
);

// The file does not say whether its prices include VAT: the import waits for the answer (CU-04 step 3).
export const VatAsk = (): JSX.Element => {
  const lists = useLists();
  const question = lists.data.vatQuestion;
  return (
    <>
      <div class={styles.head}>
        <h2 class={`${text.section} ${styles.title}`}>Una pregunta</h2>
      </div>
      <div class={styles.body}>
        <Notice tone="info" icon="file-spreadsheet" isInline class={styles.fileNotice}>
          <b>{question.file}</b>
          {` · ${formatThousands(question.readCount)} productos leídos`}
        </Notice>
        <Question />
        <Disclosure
          summary="Ejemplo de la planilla"
          value={`${question.sample.length} renglones`}
          isInCard
          isOpen
        >
          <Facts rows={question.sample} />
        </Disclosure>
      </div>
      <div class={`${styles.body} ${styles.foot}`}>
        <Button variant="primary" size="lg" isBlock onClick={lists.confirmVat}>
          <Icon name="check" />
          Confirmar e importar
        </Button>
      </div>
    </>
  );
};
