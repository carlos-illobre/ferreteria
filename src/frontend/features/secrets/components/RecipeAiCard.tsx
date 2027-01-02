// ADR-0067 §9, RF-CF-16: the AI that learns how a new supplier's list is read: its model and the key of its provider, apart from the
// photos'. The key of another provider, no longer used, only to delete it while it is loaded.
import type { JSX } from "preact";
import { Button, Card, LinkButton, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import { aiProviders } from "@shared/reading/aiProviders";
import { recipeModels } from "@shared/reading/recipeModels";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SecretsData } from "@shared/secrets/types";
import { SecretRow } from "./SecretRow";
import styles from "./SecretRow.module.css";

export interface RecipeAiCardProps {
  data: SecretsData;
  onModel: () => void;
  onLoad: (id: SecretId) => void;
  onDelete: (id: SecretId) => void;
}

const ModelRow = ({ data, onModel }: Pick<RecipeAiCardProps, "data" | "onModel">): JSX.Element => {
  const { recipeModel: model } = data;
  const [verb, icon] = model ? (["Cambiar", "refresh-cw"] as const) : (["Elegir", "bot"] as const);
  return (
    <div class={styles.row}>
      <Tile icon="file-spreadsheet" tone={model ? "brand" : "muted"} />
      <div class={styles.text}>
        <span class={styles.name}>El modelo</span>
        <span class={styles.use}>Aprende a leer la planilla de un proveedor nuevo.</span>
        <span class={styles.state}>
          <Pill size="sm" {...(model ? { tone: "brand" } : {})}>
            {model ? recipeModels[model].name : "Sin elegir"}
          </Pill>
        </span>
      </div>
      <div class={styles.actions}>
        <Button variant="soft" icon={icon} onClick={onModel}>
          {`${verb} el modelo`}
        </Button>
      </div>
    </div>
  );
};

interface UnusedKeyProps {
  name: string;
  secret: SecretsData["secrets"][number] | undefined;
  onDelete: () => void;
}

const UnusedKey = ({ name, secret, onDelete }: UnusedKeyProps): JSX.Element | null =>
  secret?.state === "loaded" ? (
    <p class={styles.unused}>
      {`Quedó cargada la clave de ${name}, que no se usa. `}
      <LinkButton onClick={onDelete}>Borrar</LinkButton>
    </p>
  ) : null;

export const RecipeAiCard = ({ data, onModel, onLoad, onDelete }: RecipeAiCardProps): JSX.Element => {
  const inUse = data.recipeModel && aiProviders[recipeModels[data.recipeModel].provider];
  return (
    <Card title="Las listas de proveedores nuevas" isPop delay={40}>
      <ModelRow data={data} onModel={onModel} />
      {Object.values(aiProviders).map(({ name, recipeKey }) => {
        const secret = data.secrets.find(({ id }) => id === recipeKey);
        return secret && recipeKey === inUse?.recipeKey ? (
          <SecretRow
            key={recipeKey}
            secret={secret}
            loadText={`Cargar la clave de ${name} de las listas`}
            onLoad={() => onLoad(recipeKey)}
            onDelete={() => onDelete(recipeKey)}
          />
        ) : (
          <UnusedKey key={recipeKey} name={name} secret={secret} onDelete={() => onDelete(recipeKey)} />
        );
      })}
    </Card>
  );
};
