// CU-03 RF-GE-10 ADR-0034 §1
import type { JSX } from "preact";
import { Disclosure, Facts } from "@modules/ui-kit/client/ui/index";
import type { AnomalyDetail } from "@shared/anomalies/types";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./Examples.module.css";

type ExamplesDetail = Extract<AnomalyDetail, { type: "examples" }>;

// The examples for the AI test, one under the other: each one opens to its photo and what was typed for it, to
// check they say the same before the test. The photo loads only when it is opened.
export const Examples = ({ detail }: { detail: ExamplesDetail }): JSX.Element => (
  <>
    <p class={`${text.quiet} ${styles.note}`}>{detail.note}</p>
    <div class={styles.examples}>
      {detail.examples.map((example) => (
        <Disclosure key={example.id} summary={example.title}>
          <div class={styles.example}>
            <img
              src={example.photo}
              alt={`La foto de ${example.title}`}
              loading="lazy"
              class={styles.photo}
            />
            <Facts rows={example.facts} />
          </div>
        </Disclosure>
      ))}
    </div>
  </>
);
