// RF-GE-10 ADR-0052 §2: the card of the photos for the AI test: how many of each kind, in one line, and the way to
// check them.
import type { JSX } from "preact";
import { Button, Card, Help } from "@modules/ui-kit/client/ui/index";
import type { AiExamplesData } from "@shared/admin/types";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AiExamplesCard.module.css";

const AiHelp = (): JSX.Element => (
  <Help title="Las fotos para la prueba de IA" width={360}>
    <p>
      Mientras no se elige la IA que lee los documentos, cada foto que se carga a mano se guarda con lo que se
      cargó, hasta juntar <b>20</b>.
    </p>
    <p>Con ellas se prueba qué IA lee mejor. Antes, revisá que lo cargado coincida con cada foto.</p>
  </Help>
);

export const AiExamplesCard = (props: {
  groups: AiExamplesData["groups"];
  onOpen: () => void;
}): JSX.Element => {
  const total = props.groups.reduce((sum, group) => sum + group.examples.length, 0);
  return (
    <Card title="Fotos para la prueba de IA" help={<AiHelp />} isPop class={styles.card}>
      <div class={styles.body}>
        <p class={`${text.quiet} ${styles.note}`}>
          {`Las ${total} fotos guardadas, cada una con lo que se cargó: `}
          {props.groups.map(({ name, examples }) => `${name.toLowerCase()} ${examples.length}`).join(" · ")}.
        </p>
        <Button variant="soft" icon="image" onClick={props.onOpen}>
          Revisar las fotos
        </Button>
      </div>
    </Card>
  );
};
