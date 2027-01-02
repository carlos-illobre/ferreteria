// CU-04 RF-LP-02 RF-LP-21: a sheet that cannot go on by itself: the AI's key is missing, or it could not be read. Why, who can go on with it, and
// what can be done here.
import type { JSX } from "preact";
import { canDo } from "@domain/Access/canDo";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Card, CardBody, ForeignText, Tile } from "@modules/ui-kit/client/ui/index";
import type { SheetStep } from "@shared/lists/sheetPathTypes";
import { usePath } from "../usePath";
import styles from "./Path.module.css";

const Again = (): JSX.Element => {
  const path = usePath();
  return (
    <Button
      variant="primary"
      icon="refresh-cw"
      isBusy={path.sending.value === "redo"}
      onClick={() => path.decide("redo")}
    >
      Probar otra vez
    </Button>
  );
};

const KeyButtons = ({ canUseReader }: { canUseReader: boolean }): JSX.Element => {
  const path = usePath();
  const navigate = useNavigate();
  const canLoad = canDo("secrets.manage");
  return (
    <>
      {canLoad && (
        <Button variant="primary" icon="key-round" onClick={() => navigate("/secrets")}>
          Cargar la clave
        </Button>
      )}
      {canUseReader && (
        <Button
          variant={canLoad ? "soft" : "primary"}
          isBusy={path.sending.value === "reader"}
          onClick={() => path.decide("reader")}
        >
          Importar con el lector de antes
        </Button>
      )}
    </>
  );
};

type StoppedStep = Extract<SheetStep, { kind: "noKey" | "failed" }>;

const NoKeyText = ({ step }: { step: Extract<StoppedStep, { kind: "noKey" }> }): JSX.Element => (
  <>
    <h2 class={styles.ask}>Falta la clave de la inteligencia artificial</h2>
    <p class={text.body}>Sin la clave no podemos aprender a leer listas nuevas.</p>
    <p class={text.body}>
      {canDo("secrets.manage")
        ? "Cuando la cargues, sigue sola."
        : `${step.who} la puede cargar. Después sigue sola.`}
    </p>
    {step.canUseReader && (
      <p class={text.body}>
        Si no querés esperar, el lector de antes conoce este formato. Te hacemos las mismas preguntas.
      </p>
    )}
  </>
);

const FailedText = ({ step }: { step: Extract<StoppedStep, { kind: "failed" }> }): JSX.Element => (
  <>
    <h2 class={styles.ask}>No pudimos leer esta planilla</h2>
    <p class={text.body}>{step.why}</p>
    <p class={text.body}>{step.advice}</p>
  </>
);

const Stopped = ({ step }: { step: StoppedStep }): JSX.Element =>
  step.kind === "failed" ? <FailedText step={step} /> : <NoKeyText step={step} />;

const Buttons = ({ step }: { step: StoppedStep }): JSX.Element => (
  <div class={styles.outs}>
    {step.kind === "failed" ? <Again /> : <KeyButtons canUseReader={step.canUseReader} />}
  </div>
);

const TileOf = ({ step }: { step: StoppedStep }): JSX.Element =>
  step.kind === "failed" ? (
    <Tile icon="file-question" tone="danger" />
  ) : (
    <Tile icon="key-round" tone="brand" />
  );

export const PathStopped = (): JSX.Element | null => {
  const { file, step } = usePath().path.value;
  if (step.kind !== "noKey" && step.kind !== "failed") return null;
  return (
    <Card class={styles.narrow}>
      <CardBody gap="s4">
        <span class={styles.file}>
          <TileOf step={step} />
          <span class={text.quiet}>
            <ForeignText>{file}</ForeignText>
          </span>
        </span>
        <Stopped step={step} />
        <span class={text.quiet}>Mientras tanto siguen los precios de ahora.</span>
        <Buttons step={step} />
      </CardBody>
    </Card>
  );
};
