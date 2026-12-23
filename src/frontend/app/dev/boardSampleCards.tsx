// Dev gallery: the cards of the board sample, as Pedidos draws them.
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Pill } from "@modules/ui-kit/client/ui/index";
import type { SampleOrder } from "./boardSampleData";
import s from "./BoardSample.module.css";
import text from "./UiGallery.module.css";

// The cards of the orders board.
const When = ({ o }: { o: SampleOrder }): JSX.Element => {
  if (o.isLate)
    return (
      <>
        <Pill tone="error" icon="clock-alert" class={s.pill}>
          Atrasado
        </Pill>
        <span class={text.quiet}>{o.exp}</span>
      </>
    );
  const pill = {
    partial: ["urgent", "package-minus"],
    done: ["success", "package-check"],
    cancel: ["outline", "circle-x"],
  } as const;
  const look = pill[o.col as keyof typeof pill];
  if (!look) return <span class={text.quiet}>{o.exp}</span>;
  return (
    <Pill tone={look[0]} icon={look[1]} class={s.pill}>
      {o.exp}
    </Pill>
  );
};

const Suggestion = ({ o }: { o: SampleOrder }): JSX.Element => (
  <>
    <div class={s.r1}>
      <Pill tone="outline" class={s.pill}>
        {o.sup}
      </Pill>
      <span class={s.amt}>{formatMoney(o.total)}</span>
    </div>
    <span class={text.quieter}>{o.n} productos bajo el mínimo</span>
    <ul class={s.lines}>
      {o.lines?.map(([name, short]) => (
        <li key={name}>
          <span>{name}</span>
          <span class={text.num}>{short}</span>
        </li>
      ))}
      {o.n > 2 && (
        <li>
          <span class={text.quieter}>y {o.n - Math.min(2, o.lines?.length ?? 0)} más</span>
        </li>
      )}
    </ul>
  </>
);

export const OrderCard = ({ o }: { o: SampleOrder }): JSX.Element => {
  if (o.col === "sug") return <Suggestion o={o} />;
  return (
    <>
      <div class={s.r1}>
        <span class={text.row}>{o.sup}</span>
        <span class={s.amt}>{formatMoney(o.total)}</span>
      </div>
      <span class={text.quieter}>
        {o.id} · {o.n} renglones · hecho {o.date === "Hoy" ? "hoy" : `el ${o.date}`}
      </span>
      <div class={s.when}>
        <When o={o} />
      </div>
    </>
  );
};
