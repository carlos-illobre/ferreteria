// CU-03 RF-AN-03 RF-AN-05 RF-VE-09 ADR-0048 §11.10 S5 UI-3 UI-4
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { useNavigate } from "@lib/router/useNavigate";
import { Disclosure, Facts, ForeignText, LinkButton } from "@modules/ui-kit/client/ui/index";
import type { AnomalyDetail } from "@shared/anomalies/types";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./FactsDetail.module.css";

type FactsOf = Extract<AnomalyDetail, { type: "facts" }>;

// RF-VE-09 RF-US-22: the sale that closed the cash register of another day.
const SaleLink = ({ label, path }: NonNullable<FactsOf["saleLink"]>): JSX.Element | null => {
  const navigate = useNavigate();
  return canDo("sales.view") ? (
    <LinkButton class={styles.link} onClick={() => navigate(path)}>
      {label}
    </LinkButton>
  ) : null;
};

// An error, a suspicious request or a copy: what it means in words and what is known of it; for an error, where in
// the code it failed, closed, for whoever fixes the app (RF-AN-05: never what the person sent).
export const FactsDetail = ({ detail }: { detail: FactsOf; id: string }): JSX.Element => (
  <>
    <p class={`${text.quiet} ${styles.note}`}>
      <ForeignText>{detail.note}</ForeignText>
    </p>
    <Facts rows={detail.facts} />
    {detail.saleLink && <SaleLink {...detail.saleLink} />}
    {detail.code && (
      <Disclosure summary="Detalle para quien arregla la aplicación" class={styles.more}>
        <ul class={styles.code}>
          {detail.code.map((line) => (
            <li key={line}>
              <ForeignText>{line}</ForeignText>
            </li>
          ))}
        </ul>
      </Disclosure>
    )}
  </>
);
