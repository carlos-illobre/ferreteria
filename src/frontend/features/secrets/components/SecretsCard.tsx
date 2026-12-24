// RF-CF-16 ADR-0049 §3: the secrets the app uses to talk to other services, one row each, never their value.
import type { JSX } from "preact";
import { Card, Help } from "@modules/ui-kit/client/ui/index";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SecretsData } from "@shared/secrets/types";
import { SecretRow } from "./SecretRow";

const SecretsHelp = (): JSX.Element => (
  <Help title="Las claves" width={360}>
    <p>
      Son las claves con las que la aplicación usa <b>otros servicios</b>: GitHub para pedir lectores y la
      inteligencia artificial que lee las fotos.
    </p>
    <p>
      Una clave cargada <b>no se vuelve a mostrar</b>, ni siquiera a quien la cargó: solo se ve el día en que
      se cargó. Si hay que cambiarla, se reemplaza por otra.
    </p>
  </Help>
);

export interface SecretsCardProps {
  data: SecretsData;
  onLoad: (id: SecretId) => void;
  onDelete: (id: SecretId) => void;
  // S3 SRV-2: the GitHub project of the requests, next to its key.
  onRepo: () => void;
}

export const SecretsCard = ({ data, onLoad, onDelete, onRepo }: SecretsCardProps): JSX.Element => (
  <Card title="Las claves" help={<SecretsHelp />} isPop>
    {data.secrets.map((secret) => (
      <SecretRow
        key={secret.id}
        secret={secret}
        project={secret.id === "githubIssuesToken" ? { repo: data.issuesRepo, onChange: onRepo } : null}
        onLoad={() => onLoad(secret.id)}
        onDelete={() => onDelete(secret.id)}
      />
    ))}
  </Card>
);
