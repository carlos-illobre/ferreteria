// RF-VE-18, RF-GE-14: «¿Cuánto trae lo que dice la lista?», asked when a product starts to be sold by metre, kilo or litre, with the sum in sight:
// «$ 50.000 ÷ 25 kg = $ 2.000 por kilo». Asked again, it has what was said.
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import type { FormProblem } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { Field, FormDialog, Input } from "@modules/ui-kit/client/ui/index";
import { textLimits } from "@shared/bounds/textLimits";
import { listedPriceOf } from "@shared/sell/listedPriceOf";
import { perSaleUnit } from "@shared/sell/perSaleUnit";
import { saleUnitNames } from "@shared/sell/saleUnitNames";
import { typedContent } from "@shared/sell/typedContent";
import type { Product, SaleUnit } from "@shared/sell/types";
import type { ChosenUnit } from "@shared/sell/unitPatch";
import { stockTexts } from "./stockTexts";
import { StockQuestion } from "./StockQuestion";
import { StockChange } from "./StockChange";
import styles from "./SaleUnitFlow.module.css";

export interface ContentQuestionProps {
  product: Product;
  unit: SaleUnit;
  onAccept: (chosen: ChosenUnit) => void;
  onClose: () => void;
}

interface BoxProps {
  unit: SaleUnit;
  onSave: () => void;
}

const BOX = "sale-unit-content";
const STOCK = "sale-unit-stock";

const Sum = ({ product, unit, content }: ContentQuestionProps & { content: number }): JSX.Element => {
  const { one, short } = saleUnitNames(unit);
  const listed = listedPriceOf(product);
  return (
    <p class={styles.sum}>
      {`${formatMoney(listed)} ÷ ${formatDecimal(content)} ${short} = ${formatMoney(perSaleUnit(listed, content))} por ${one}`}
    </p>
  );
};

const Said = (props: ContentQuestionProps & { content: number | null }): JSX.Element => (
  <>
    {props.content !== null && (
      <>
        <Sum {...props} content={props.content} />
        <StockChange product={props.product} to={{ unit: props.unit, content: props.content }} />
      </>
    )}
    <p class={styles.note}>Queda recordado en este producto, también cuando llegue una lista nueva.</p>
  </>
);

// What was said before, if it is the same unit.
const initialOf = ({ product, unit }: ContentQuestionProps): string =>
  formatDecimal(product.unit === unit ? (product.content ?? 1) : 1);

// In the same unit with another content, and something counted or a minimum: what happens to them is asked.
const isAsked = ({ product, unit }: ContentQuestionProps, content: number | null): boolean =>
  content !== null && product.unit === unit && product.content !== content && stockTexts.hasSome(product);

const problemsOf = (content: number | null, isUnsaid: boolean): FormProblem[] => [
  ...(content === null
    ? [{ id: BOX, name: "cuánto trae", wrong: "Escribí un número mayor que cero, como 25 o 0,5." }]
    : []),
  ...(isUnsaid ? [{ id: STOCK, name: "decir qué cambió" }] : []),
];

interface Answer {
  text: string;
  setText: (text: string) => void;
  chosen: ChosenUnit;
  isAsked: boolean;
  setCorrection: (isCorrection: boolean) => void;
  problems: FormProblem[];
}

const useAnswer = (props: ContentQuestionProps): Answer => {
  const [text, setText] = useState(initialOf(props));
  const [isCorrection, setCorrection] = useState<boolean>();
  const content = typedContent(text);
  const asked = isAsked(props, content);
  return {
    ...{ text, setText, setCorrection, isAsked: asked },
    chosen: { unit: props.unit, content, ...(asked ? { isCorrection } : {}) },
    problems: problemsOf(content, asked && isCorrection === undefined),
  };
};

const ContentBox = ({ text, setText, unit, onSave }: Pick<Answer, "text" | "setText"> & BoxProps) => {
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => box.current?.select(), []);
  return (
    <Field label="Trae" for={BOX}>
      <Input
        id={BOX}
        inputRef={box}
        value={text}
        suffix={saleUnitNames(unit).short}
        maxLength={textLimits.number}
        isNumeric
        inputMode="decimal"
        hasFocus
        onInput={setText}
        onSave={onSave}
      />
    </Field>
  );
};

export const ContentQuestion = (props: ContentQuestionProps): JSX.Element => {
  const { product, unit, onAccept, onClose } = props;
  const answer = useAnswer(props);
  const { chosen, problems } = answer;
  const accept = (): void => {
    if (problems.length === 0) onAccept(chosen);
  };
  return (
    <FormDialog
      title="¿Cuánto trae lo que dice la lista?"
      subtitle={product.name}
      icon="package"
      width={440}
      saveText="Aceptar"
      problems={problems}
      onSave={accept}
      onClose={onClose}
    >
      <ContentBox {...answer} unit={unit} onSave={accept} />
      <Said {...props} content={chosen.content} />
      {answer.isAsked && (
        <StockQuestion
          id={STOCK}
          product={product}
          to={chosen}
          value={chosen.isCorrection ?? null}
          onChange={answer.setCorrection}
        />
      )}
    </FormDialog>
  );
};
