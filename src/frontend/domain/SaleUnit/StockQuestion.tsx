// RF-VE-18: what it brings, changed in the same unit: whether it was wrong or it brings another quantity now, with the stock and the minimum each
// one leaves. None is chosen beforehand.
import type { JSX } from "preact";
import { Field, Icon } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { type ChosenUnit, unitPatch } from "@shared/sell/unitPatch";
import { stockTexts } from "./stockTexts";
import styles from "./SaleUnitFlow.module.css";

export interface StockQuestionProps {
  // Of the first answer, where the cursor goes when it is missing.
  id: string;
  product: Product;
  to: ChosenUnit;
  value: boolean | null;
  onChange: (isCorrection: boolean) => void;
}

export const StockQuestion = ({ id, product, to, value, onChange }: StockQuestionProps): JSX.Element => {
  const corrected = { ...product, ...unitPatch(product, { ...to, isCorrection: true }) };
  const answers = [
    { isCorrection: true, text: stockTexts.corrected(product, corrected) },
    { isCorrection: false, text: stockTexts.kept(product) },
  ];
  return (
    <Field label="¿Qué cambió?" for={id}>
      <div class={styles.list} role="radiogroup" aria-label="¿Qué cambió?">
        {answers.map(({ isCorrection, text }) => (
          <button
            key={text}
            id={isCorrection ? id : undefined}
            type="button"
            role="radio"
            aria-checked={value === isCorrection}
            class={`${styles.option} ${styles.what}`}
            onClick={() => onChange(isCorrection)}
          >
            {text}
            {value === isCorrection && <Icon name="check" size="s" />}
          </button>
        ))}
      </div>
    </Field>
  );
};
