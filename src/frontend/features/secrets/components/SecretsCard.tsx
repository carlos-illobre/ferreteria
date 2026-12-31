// RF-CF-16 ADR-0049 §3: the secrets the app uses to talk to other services, one row each, never their value; the ones of the AI, in
// their own card (AiCard).
import type { JSX } from "preact";
import { Card, Help } from "@modules/ui-kit/client/ui/index";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SecretsData } from "@shared/secrets/types";
import { isPayrollOpen } from "@shared/roles/isPayrollOpen";
import { CareList } from "./CareList";
import { GmailPart } from "./GmailPart";
import { SecretRow } from "./SecretRow";

// What they are for and how they are looked after, in one «?».
const SecretsHelp = (): JSX.Element => (
  <Help title="Las claves" width={400}>
    <p>
      Son las claves con las que la aplicación usa <b>otros servicios</b>: GitHub para pedir lectores, el
      Gmail del negocio y, más abajo, la inteligencia artificial que lee las fotos. Si hay que cambiar una, se
      reemplaza por otra.
    </p>
    <CareList />
  </Help>
);

export interface SecretsCardProps {
  data: SecretsData;
  onLoad: (id: SecretId) => void;
  onDelete: (id: SecretId) => void;
  // RF-CF-27: how to renew one that expires.
  onRenew: (id: SecretId) => void;
  // S3 SRV-2: the GitHub project of the requests, next to its key.
  onRepo: () => void;
  // CU-28: the business Gmail changed, so there is a new notice.
  onMail: () => void;
}

export const SecretsCard = (props: SecretsCardProps): JSX.Element => (
  <Card title="Las claves" help={<SecretsHelp />} isPop>
    {props.data.secrets
      .filter(({ id }) => id === "githubIssuesToken")
      .map((secret) => (
        <SecretRow
          key={secret.id}
          secret={secret}
          project={{ repo: props.data.issuesRepo, onChange: props.onRepo }}
          onLoad={() => props.onLoad(secret.id)}
          onDelete={() => props.onDelete(secret.id)}
          onRenew={() => props.onRenew(secret.id)}
        />
      ))}
    {/* Its first use are the salary receipts: it shows with them (RF-RS-37). */}
    {isPayrollOpen() && <GmailPart onChanged={props.onMail} />}
  </Card>
);
