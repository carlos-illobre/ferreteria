// CU-04 step 5, RF-LP-07 RF-LP-21 RF-LP-22: what an import ended in: what changed, what was not read and why, that it was checked against the
// sheet, and the products that keep their price of before.
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  ActionBar,
  Button,
  Card,
  CardBody,
  ForeignText,
  Hero,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import type { SheetResult } from "@shared/lists/sheetPathTypes";
import { averageText } from "../pathTexts";
import { usePath } from "../usePath";
import { CheckedCard, KeptCard, UnreadCard } from "./ResultCards";
import styles from "./Path.module.css";

const thousands = { hasThousands: true };

const figuresOf = (result: SheetResult): [label: string, count: number, note: string | null][] => [
  ["Nuevos", result.newCount, null],
  ["Subieron", result.up.count, averageText(result.up.averagePercent)],
  ["Bajaron", result.down.count, averageText(result.down.averagePercent)],
  ["Siguen igual", result.sameCount, null],
  ["Ya no están", result.goneCount, result.goneCount ? "Quedan discontinuados" : null],
];

const Figures = ({ result }: { result: SheetResult }): JSX.Element => (
  <dl class={styles.figures}>
    {figuresOf(result).map(([label, count, note]) => (
      <div key={label}>
        <dt class={text.quiet}>{label}</dt>
        <dd>
          <b>{formatThousands(count)}</b>
          {note && <span class={text.quieter}>{note}</span>}
        </dd>
      </div>
    ))}
  </dl>
);

const SeeChanges = (): JSX.Element => {
  const navigate = useNavigate();
  const isPhone = useViewport().isPhone.value;
  const button = (
    <Button variant="primary" size="lg" isBlock={isPhone} onClick={() => navigate("/price-history")}>
      Ver los precios que cambiaron
    </Button>
  );
  return isPhone ? <ActionBar>{button}</ActionBar> : button;
};

export const PathResult = (): JSX.Element | null => {
  const { sheetId, file, step } = usePath().path.value;
  if (step.kind !== "imported") return null;
  const { result } = step;
  return (
    <div class={styles.result}>
      <Card>
        <CardBody gap="s4">
          <div class={styles.hero}>
            <Hero label="Lista importada" note={<ForeignText>{`${file} · ${result.when}`}</ForeignText>}>
              {countText(result.productCount, "producto", thousands)}
            </Hero>
            <SeeChanges />
          </div>
          <Figures result={result} />
        </CardBody>
      </Card>
      <div class={styles.two}>
        {result.unreadCount > 0 && <UnreadCard sheetId={sheetId} result={result} />}
        <div class={styles.column}>
          <CheckedCard result={result} />
          {result.kept.length > 0 && <KeptCard kept={result.kept} />}
        </div>
      </div>
    </div>
  );
};
