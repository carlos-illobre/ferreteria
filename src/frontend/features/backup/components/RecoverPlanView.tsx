// CU-20 RF-CF-33: a copy ready to be recovered: what would be lost, with numbers, and what changes for the people, before writing the word.
import type { JSX } from "preact";
import { Button, Input, Notice } from "@modules/ui-kit/client/ui/index";
import { recoverWord } from "@shared/backup/recoverWord";
import type { RecoverPlan } from "@shared/backup/types";
import type { Recover } from "../createRecover";
import styles from "./RecoverCard.module.css";

const Lost = ({ lost }: { lost: string[] }): JSX.Element =>
  lost.length === 0 ? (
    <p class={styles.line}>No se cargaron ventas, recepciones ni pagos después.</p>
  ) : (
    <>
      <p class={styles.line}>Se pierde lo hecho después:</p>
      <ul class={styles.lost}>
        {lost.map((one) => (
          <li key={one}>{one}</li>
        ))}
      </ul>
    </>
  );

// The same for every copy.
const always = [
  "Todos tienen que volver a entrar, y a registrar la huella de su celular.",
  "Lo que se cambió o se borró después (precios, stock, clientes, datos que alguien pidió borrar) vuelve a como estaba: revisalo.",
  "Lo que hay ahora no se borra: queda guardado en el servidor, y se puede volver atrás.",
  "Nadie puede guardar nada mientras tanto: un minuto o dos.",
];

const Word = ({ recover }: { recover: Recover }): JSX.Element => (
  <label class={styles.word}>
    <span>
      Para seguir, escribí <b>{recoverWord}</b>
    </span>
    <Input
      value={recover.word.value}
      label={`Escribí ${recoverWord}`}
      maxLength={20}
      onInput={(text) => (recover.word.value = text)}
    />
  </label>
);

export const RecoverPlanView = ({ recover, plan }: { recover: Recover; plan: RecoverPlan }): JSX.Element => (
  <div class={styles.plan}>
    <h3 class={styles.title}>{`Volvés a como estaba el sistema: ${plan.when}`}</h3>
    {plan.hasChanged && (
      <Notice tone="urgent" icon="triangle-alert" isInline>
        No se recuperó: mientras tanto se guardó algo más. Mirá de nuevo qué se pierde.
      </Notice>
    )}
    <Lost lost={plan.lost} />
    {plan.missingFiles > 0 && (
      <Notice tone="urgent" icon="triangle-alert" isInline>
        {`${plan.missingFiles} fotos o archivos ya no están en ningún lado: lo que los tenía queda sin ellos.`}
      </Notice>
    )}
    <ul class={styles.notes}>
      {[...always, ...plan.notes].map((note) => (
        <li key={note}>{note}</li>
      ))}
    </ul>
    <Word recover={recover} />
    <div class={styles.foot}>
      <Button variant="soft" onClick={() => void recover.leave()}>
        Dejar todo como está
      </Button>
      <Button
        variant="dangerStrong"
        icon="history"
        isDisabled={!recover.hasWord.value}
        isBusy={recover.isBusy.value}
        onClick={() => void recover.confirm()}
      >
        Recuperar esta copia
      </Button>
    </div>
  </div>
);
