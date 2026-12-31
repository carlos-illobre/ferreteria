// ADR-0034 §1: how to get each provider's key, step by step, for someone who never did, and how to look after it: one only for
// this application, that works for nothing else and with little to spend, and where to cancel it. From their own pages:
// https://aistudio.google.com/docs/api-key and /docs/billing; https://platform.claude.com/docs/en/manage-claude/api-keys and
// /docs/en/about-claude/pricing. They open in another tab, which knows nothing of this one.
import type { JSX } from "preact";
import { KeyPageLink } from "./RenewSteps";
import styles from "./RenewSteps.module.css";

export const GoogleKeySteps = (): JSX.Element => (
  <ol class={styles.steps}>
    <li>
      Entrá con la cuenta de Google del negocio a{" "}
      <KeyPageLink href="https://aistudio.google.com/apikey">las claves de Google AI Studio</KeyPageLink>.
    </li>
    <li>
      Tocá <b>Create API key</b> y elegí el proyecto. Hacé una <b>solo para esta aplicación</b>.
    </li>
    <li>Copiala y pegala acá abajo.</li>
    <li>
      Si la cuenta es paga, ponele un tope de gasto: página <b>Spend</b>, <b>Monthly spend cap</b>,{" "}
      <b>Edit spend cap</b>.
    </li>
    <li>Si alguien más llega a tener la clave, borrala en la misma página, creá otra y cargala acá.</li>
  </ol>
);

export const AnthropicKeySteps = (): JSX.Element => (
  <ol class={styles.steps}>
    <li>
      En{" "}
      <KeyPageLink href="https://platform.claude.com/spending/billing">
        Billing, de la consola de Claude
      </KeyPageLink>
      , cargá solo el crédito que quieras gastar (desde 5 dólares).
    </li>
    <li>
      En <KeyPageLink href="https://platform.claude.com/keys/api-keys">las claves de la consola</KeyPageLink>,
      tocá <b>Create key</b>. Hacé una <b>solo para esta aplicación</b>.
    </li>
    <li>
      En <b>Scope</b> elegí un solo espacio de trabajo: con toda la organización, acá no anda.
    </li>
    <li>Copiala y pegala acá abajo.</li>
    <li>
      Si alguien más llega a tener la clave, tocá <b>Disable</b> o <b>Delete</b> en la misma página, creá otra
      y cargala acá.
    </li>
  </ol>
);
