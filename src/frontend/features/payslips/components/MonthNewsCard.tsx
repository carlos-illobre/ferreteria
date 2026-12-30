// RF-RS-13: what happened in the month, the only thing that is asked every time. Each tap is saved and works the receipt out again.
import type { JSX } from "preact";
import { Card, Setting, Stepper } from "@modules/ui-kit/client/ui/index";
import type { OpenReceipt } from "../createReceipt";
import styles from "../Payslips.module.css";
import { newsAmount, newsTexts } from "../newsTexts";

export const MonthNewsCard = ({ open }: { open: OpenReceipt }): JSX.Element => {
  const news = open.news.value;
  return (
    <Card title="Qué pasó en el mes">
      <div class={styles.data}>
        {open.receipt.value.askedNews.map((id) => {
          const { name, detail, step } = newsTexts[id];
          return (
            <Setting
              key={id}
              name={name}
              detail={detail}
              control={
                <Stepper
                  {...{ label: name, ...newsAmount(id, news[id]) }}
                  onStep={(direction) => void open.addTo(id, direction * step)}
                />
              }
            />
          );
        })}
        <Setting name="¿Tuvo una licencia?" detail="Se paga como trabajado: no hace falta anotarla" />
      </div>
    </Card>
  );
};
