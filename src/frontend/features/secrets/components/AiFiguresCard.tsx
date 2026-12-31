// RF-CF-29: how often the reading of photos fails with the model in use, for whoever decides on keeping it: the last 7 and
// 30 days, why, at what hours, and how much people had to correct. It says when it is still too little to judge.
import type { JSX } from "preact";
import { Card, CardBody, Help, MeterRows, MiniStat, Notice } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import type { AiFigures, AiPeriod } from "@shared/reading/aiFigures";
import { aiModels, aiProviderOf } from "@shared/reading/aiModels";
import type { AiChosen } from "@shared/secrets/types";
import {
  correctedText,
  failedShare,
  failedText,
  failureNames,
  fewText,
  hourText,
  photosText,
} from "../aiTexts";
import styles from "./AiFiguresCard.module.css";

const FiguresHelp = (): JSX.Element => (
  <Help title="Cómo anda la lectura" width={400}>
    <p>
      Cuenta <b>cada intento</b> de leer una foto. Si el servicio dice que está saturado, la aplicación prueba
      una vez más sola, y ese primer corte se cuenta igual.
    </p>
    <p>
      Son los del modelo y el tipo de cuenta elegidos ahora. Se guardan un año, sin las fotos ni lo que dicen.
    </p>
  </Help>
);

const Period = ({ label, period }: { label: string; period: AiPeriod }): JSX.Element => (
  <MiniStat label={label} note={failedText(period)} isRound>
    <span class={styles.share}>{period.attempts === 0 ? "—" : `${failedShare(period)} %`}</span>
  </MiniStat>
);

const Failures = ({ failures }: Pick<AiPeriod, "failures">): JSX.Element | null =>
  failures.length === 0 ? null : (
    <section class={styles.part}>
      <h3 class={text.row}>Por qué falló, en 30 días</h3>
      <MeterRows
        gap="s2"
        rows={failures.map(({ outcome, count }) => ({
          key: outcome,
          label: failureNames[outcome],
          amount: count,
          value: count,
          meterLabel: failureNames[outcome],
        }))}
      />
    </section>
  );

const Hours = ({ hours }: Pick<AiFigures, "hours">): JSX.Element => (
  <section class={styles.part}>
    <h3 class={text.row}>Cuánto falló a cada hora, en 30 días</h3>
    <MeterRows
      gap="s2"
      rows={hours.map((hour) => ({
        key: String(hour.hour),
        label: `${hour.hour} h`,
        amount: hourText(hour),
        value: failedShare(hour),
        meterLabel: `Fallas a las ${hour.hour} h`,
      }))}
    />
  </section>
);

const Figures = ({ figures }: { figures: AiFigures }): JSX.Element => {
  const { week, month, hours } = figures;
  const few = fewText(month);
  return (
    <>
      <div class={styles.periods}>
        <Period label="Fallas, últimos 7 días" period={week} />
        <Period label="Fallas, últimos 30 días" period={month} />
      </div>
      {few && (
        <Notice tone="info" icon="hourglass" isInline>
          {few}
        </Notice>
      )}
      <p class={text.body}>
        {photosText(month)} {correctedText(month)}
      </p>
      <Failures failures={month.failures} />
      <Hours hours={hours} />
    </>
  );
};

export const AiFiguresCard = ({ ai }: { ai: AiChosen }): JSX.Element => (
  <Card title="Cómo anda la lectura" help={<FiguresHelp />} isPop delay={60}>
    <CardBody>
      <span class={text.quiet}>
        {aiModels[ai.model].name}
        {aiProviderOf(ai.model).free && `, con cuenta ${ai.plan === "free" ? "gratis" : "paga"}`}
      </span>
      {ai.figures ? (
        <Figures figures={ai.figures} />
      ) : (
        <p class={text.body}>
          Todavía no se leyó ninguna foto así. Cuando se lean, acá vas a ver cada cuánto falla y a qué hora.
        </p>
      )}
    </CardBody>
  </Card>
);
