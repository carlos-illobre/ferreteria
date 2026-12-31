// ADR-0034 §1: how to get each provider's key, step by step, for someone who never did, and how to look after it: one only for
// this application, that works for nothing else and with little to spend, and where to cancel it. From their own pages:
// https://aistudio.google.com/docs/api-key and /docs/billing; https://platform.claude.com/docs/en/manage-claude/api-keys and
// /docs/en/about-claude/pricing. They open in another tab, which knows nothing of this one.
import type { JSX } from "preact";
import { KeyPageLink, PasteStep } from "./RenewSteps";
import styles from "./RenewSteps.module.css";

export const GoogleKeySteps = (): JSX.Element => (
  <ol class={styles.steps}>
    <li>
      Abrí <KeyPageLink href="https://aistudio.google.com/apikey">las claves de Google AI Studio</KeyPageLink>{" "}
      (en otra pestaña) y entrá con la cuenta de Google del negocio.
    </li>
    <li>
      Tocá <b>Create API key</b> y elegí el proyecto. Hacé una <b>solo para esta aplicación</b>; si te pide un
      nombre, poné «Ferrebress pruebas». Las que se crean ahí ya sirven solo para Gemini.
    </li>
    <li>
      Si la cuenta es paga, ponele un tope: en la página <b>Spend</b>, <b>Monthly spend cap</b>,{" "}
      <b>Edit spend cap</b>.
    </li>
    <li>Copiá la clave y no se la pases a nadie.</li>
    <PasteStep isFieldHere />
    <li>
      Si dudás de que alguien la tenga, borrala en esa misma página o en Google Cloud, creá otra y cargala acá
      con <b>Reemplazar</b>.
    </li>
  </ol>
);

export const AnthropicKeySteps = (): JSX.Element => (
  <ol class={styles.steps}>
    <li>
      Abrí{" "}
      <KeyPageLink href="https://platform.claude.com/keys/api-keys">
        las claves de la consola de Claude
      </KeyPageLink>{" "}
      (en otra pestaña). No tiene cuenta gratis: en{" "}
      <KeyPageLink href="https://platform.claude.com/spending/billing">Billing</KeyPageLink> cargá solo el
      crédito que quieras gastar (desde 5 dólares).
    </li>
    <li>
      Tocá <b>Create key</b>. Hacé una <b>solo para esta aplicación</b>, por ejemplo «Ferrebress pruebas», y
      en <b>Scope</b> elegí un solo espacio de trabajo, no toda la organización: si no, acá no anda.
    </li>
    <li>Copiá la clave y no se la pases a nadie.</li>
    <PasteStep isFieldHere />
    <li>
      Si dudás de que alguien la tenga, en esa misma página tocá <b>Disable</b> o <b>Delete</b>, creá otra y
      cargala acá con <b>Reemplazar</b>.
    </li>
  </ol>
);
