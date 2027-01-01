// ADR-0034 §1, RF-CF-16, RF-CF-29: the AI that reads the photos: the model chosen and the key of its provider, the only one in sight;
// the key of another provider, no longer used, only as a line to delete it while it is loaded.
import type { JSX } from "preact";
import { Button, Card, LinkButton, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import { aiModels, aiProviderOf } from "@shared/reading/aiModels";
import { aiProviders, type AiProvider } from "@shared/reading/aiProviders";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { AiChosen, SecretShown, SecretsData } from "@shared/secrets/types";
import { SecretRow } from "./SecretRow";
import styles from "./SecretRow.module.css";

export interface AiCardProps {
  data: SecretsData;
  onModel: () => void;
  onLoad: (id: SecretId) => void;
  onDelete: (id: SecretId) => void;
}

const Chosen = ({ ai }: { ai: AiChosen | null }): JSX.Element =>
  ai ? (
    <Pill size="sm" tone="brand">
      {aiModels[ai.model].name}
    </Pill>
  ) : (
    <>
      <Pill size="sm">Sin elegir</Pill>
      <span class={styles.without}>Las fotos no se leen: los datos se cargan a mano.</span>
    </>
  );

const ModelRow = ({ ai, onModel }: { ai: AiChosen | null; onModel: () => void }): JSX.Element => (
  <div class={styles.row}>
    <Tile icon="scan-text" tone={ai ? "brand" : "muted"} />
    <div class={styles.text}>
      <span class={styles.name}>El modelo</span>
      <span class={styles.use}>Lee remitos, facturas, hojas del cuaderno y comprobantes.</span>
      <span class={styles.state}>
        <Chosen ai={ai} />
      </span>
    </div>
    <div class={styles.actions}>
      <Button variant="soft" icon={ai ? "refresh-cw" : "bot"} onClick={onModel}>
        {ai ? "Cambiar el modelo" : "Elegir el modelo"}
      </Button>
    </div>
  </div>
);

interface UnusedKeyProps {
  provider: AiProvider;
  secret: SecretShown;
  onDelete: () => void;
}

const UnusedKey = ({ provider, secret, onDelete }: UnusedKeyProps): JSX.Element => (
  <p class={styles.unused}>
    {`Quedó cargada la clave de ${provider.name}${secret.ending ? ` (termina en ${secret.ending})` : ""}, que no se usa. `}
    <LinkButton onClick={onDelete}>Borrar</LinkButton>
  </p>
);

export const AiCard = ({ data, onModel, onLoad, onDelete }: AiCardProps): JSX.Element => {
  const { ai, secrets } = data;
  const provider = ai && aiProviderOf(ai.model);
  const shownOf = (one: AiProvider | null): SecretShown | undefined =>
    secrets.find(({ id }) => id === one?.key);
  const secret = shownOf(provider);
  return (
    <Card title="La lectura de fotos" isPop delay={40}>
      <ModelRow ai={ai} onModel={onModel} />
      {provider && secret && (
        <SecretRow
          key={secret.id}
          secret={secret}
          loadText={`Cargar la clave de ${provider.name}`}
          onLoad={() => onLoad(secret.id)}
          onDelete={() => onDelete(secret.id)}
        />
      )}
      {Object.values(aiProviders).map((one) => {
        const other = shownOf(one);
        return one.key !== provider?.key && other?.state === "loaded" ? (
          <UnusedKey key={one.key} provider={one} secret={other} onDelete={() => onDelete(one.key)} />
        ) : null;
      })}
    </Card>
  );
};
