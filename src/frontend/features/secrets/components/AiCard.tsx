// ADR-0034 §1 and §7, RF-CF-16: the AI that reads the photos: the model chosen, with the warning of a free account always in
// sight, and the key of each provider, kept side by side: the one of the model in use is missed when it is not loaded.
import type { JSX } from "preact";
import { Button, Card, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import { aiModels, aiProviderOf } from "@shared/reading/aiModels";
import { aiProviderIds, aiProviders } from "@shared/reading/aiProviders";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { AiChosen, SecretsData } from "@shared/secrets/types";
import { FreeAccountNotice } from "./FreeAccountNotice";
import { SecretRow } from "./SecretRow";
import styles from "./SecretRow.module.css";

export interface AiCardProps {
  data: SecretsData;
  onModel: () => void;
  onLoad: (id: SecretId) => void;
  onDelete: (id: SecretId) => void;
}

const accountText = ({ model, plan }: AiChosen): string => {
  if (!aiProviderOf(model).free) return "";
  return plan === "free" ? " · cuenta gratis" : " · cuenta paga";
};

const Chosen = ({ ai }: { ai: AiChosen | null }): JSX.Element =>
  ai ? (
    <Pill size="sm" tone="brand">{`${aiModels[ai.model].name}${accountText(ai)}`}</Pill>
  ) : (
    <>
      <Pill size="sm">Sin elegir</Pill>
      <span class={styles.without}>Las fotos no se leen: los datos se cargan a mano.</span>
    </>
  );

const Warning = ({ ai }: { ai: AiChosen | null }): JSX.Element | null =>
  ai?.plan === "free" ? <FreeAccountNotice provider={aiProviderOf(ai.model)} /> : null;

const ModelRow = ({ ai, onModel }: { ai: AiChosen | null; onModel: () => void }): JSX.Element => (
  <div class={styles.row}>
    <Tile icon="scan-text" tone={ai ? "brand" : "muted"} />
    <div class={styles.text}>
      <span class={styles.name}>El modelo</span>
      <span class={styles.use}>
        El que lee las fotos de remitos, facturas, hojas del cuaderno y comprobantes.
      </span>
      <span class={styles.state}>
        <Chosen ai={ai} />
      </span>
      <Warning ai={ai} />
    </div>
    <div class={styles.actions}>
      {ai ? (
        <Button variant="soft" icon="refresh-cw" onClick={onModel}>
          Cambiar el modelo
        </Button>
      ) : (
        <Button variant="soft" icon="bot" onClick={onModel}>
          Elegir el modelo
        </Button>
      )}
    </div>
  </div>
);

export const AiCard = ({ data, onModel, onLoad, onDelete }: AiCardProps): JSX.Element => {
  const { ai, secrets } = data;
  const keyInUse = ai && aiProviderOf(ai.model).key;
  return (
    <Card title="La lectura de fotos" isPop delay={40}>
      <ModelRow ai={ai} onModel={onModel} />
      {aiProviderIds.map((id) => {
        const { key, name } = aiProviders[id];
        const secret = secrets.find((one) => one.id === key);
        return (
          secret && (
            <SecretRow
              key={key}
              secret={secret}
              loadText={`Cargar la clave de ${name}`}
              isMissed={key === keyInUse}
              onLoad={() => onLoad(key)}
              onDelete={() => onDelete(key)}
            />
          )
        );
      })}
    </Card>
  );
};
