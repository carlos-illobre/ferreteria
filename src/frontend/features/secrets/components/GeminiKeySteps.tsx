// ADR-0034 §1: how to get Google's key, step by step, for someone who never did
// (https://aistudio.google.com/docs/api-key). Google opens in another tab, which knows nothing of this one.
import type { JSX } from "preact";
import { KeyPageLink, PasteStep } from "./RenewSteps";
import styles from "./RenewSteps.module.css";

export const GeminiKeySteps = (): JSX.Element => (
  <ol class={styles.steps}>
    <li>
      Abrí <KeyPageLink href="https://aistudio.google.com/apikey">las claves de Google AI Studio</KeyPageLink>{" "}
      (en otra pestaña) y entrá con la cuenta de Google del negocio. La primera vez pide aceptar sus
      condiciones.
    </li>
    <li>
      Tocá <b>Create API key</b> y elegí el proyecto: si no tenés ninguno, Google ya trae uno.
    </li>
    <li>Copiá la clave. No se la pases a nadie ni la mandes por mensaje.</li>
    <PasteStep isFieldHere />
    <li>Si dice que Google todavía no la reconoce, esperá un minuto y tocá el botón otra vez.</li>
  </ol>
);
