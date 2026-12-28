// CU-04 RF-LP-05 RF-LP-06
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  Button,
  CardBody,
  Disclosure,
  Facts,
  Help,
  Notice,
  Segmented,
} from "@modules/ui-kit/client/ui/index";
import type { VatQuestion } from "@shared/lists/types";
import { useLists } from "../useLists";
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
    <span class={text.quieter}>{useLists().vatQuestion.value?.previousNote}</span>
  </div>
);

// The file does not say whether its prices include VAT: the import waits for the answer (CU-04 step 3).
export const VatAsk = (): JSX.Element => {
  const lists = useLists();
  const question = lists.vatQuestion.value as VatQuestion;
  return (
    <>
      <div class={styles.head}>
        <h2 class={`${text.section} ${styles.title}`}>Una pregunta</h2>
      </div>
      <CardBody gap="s4" class={styles.body}>
        <Notice tone="info" icon="file-spreadsheet" isInline iconSize="m">
          <b>{question.file}</b>
          {` · ${countText(question.readCount, "producto", { hasThousands: true })} leídos`}
        </Notice>
        <Question />
        <Disclosure
          summary="Ejemplo de la planilla"
          value={countText(question.sample.length, "renglón", { many: "renglones" })}
          isInCard
          isOpen
        >
          <Facts rows={question.sample} />
        </Disclosure>
      </CardBody>
      <CardBody gap="s4" class={`${styles.body} ${styles.foot}`}>
        <Button
          variant="primary"
          size="lg"
          icon="check"
          isBlock
          data-shortcut="lists.choose"
          // RF-TE-24: the only check before the prices change.
          data-shortcut-ask
          onClick={lists.confirmVat}
        >
          Confirmar e importar
        </Button>
      </CardBody>
    </>
  );
};
