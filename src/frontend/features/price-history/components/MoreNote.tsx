// CU-04 RF-LP-07
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import type { PriceChangeKind } from "@shared/lists/priceChangeKind";
import { useHistory } from "../useHistory";
import local from "./historyText.module.css";

const totals = { up: "upCount", down: "downCount", new: "newCount", gone: "goneCount" } as const;

// An empty state with only its title.
const None = ({ title }: { title: string }): JSX.Element => (
  <div class={local.none}>
    <span class={text.section}>{title}</span>
  </div>
);

const Some = ({
  kind,
  shown,
  total,
}: {
  kind: PriceChangeKind;
  shown: number;
  total: number;
}): JSX.Element => (
  <span class={text.quieter}>
    {`${kind === "up" || kind === "down" ? "Se muestran los que más cambiaron: " : "Se muestran "}${shown} de ${formatThousands(total)}. Buscá para ver otro.`}
  </span>
);

const totalOf = (history: ReturnType<typeof useHistory>): number =>
  history.open.value?.[totals[history.kind.value]] ?? 0;

// Only some of the changes are shown, the ones that changed the most; a search finds any other.
export const MoreNote = (): JSX.Element | null => {
  const history = useHistory();
  const shown = history.rows.value.length;
  const query = history.query.value.trim();
  const total = totalOf(history);
  if (query) return shown ? null : <None title={`Ninguno con «${query}»`} />;
  if (!total) return <None title="Ninguno" />;
  return total > shown ? <Some kind={history.kind.value} shown={shown} total={total} /> : null;
};
