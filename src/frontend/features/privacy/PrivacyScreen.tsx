// RF-US-13 CU-01
// Privacidad: what Ferrebress keeps and why, readable without a session (Google asks for it to publish the
// sign-in). No frame: whoever reads it may not be in. The contact, and whether an AI reads the photos now, come from
// the server (ADR-0031 §10, ADR-0034 §7).
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Icon, ThemeToggle } from "@modules/ui-kit/client/ui/index";
import logo from "@domain/Brand/logo.svg";
import logoDark from "@domain/Brand/logo-oscuro.svg";
import type { PrivacyContact } from "@shared/privacy/types";
import { getPrivacyContact } from "./api";
import { PrivacyText } from "./components/PrivacyText";
import styles from "./PrivacyScreen.module.css";

// null: the server did not answer; undefined: still asking.
const useContact = (): PrivacyContact | null | undefined => {
  const [contact, setContact] = useState<PrivacyContact | null | undefined>(undefined);
  useEffect(() => {
    getPrivacyContact().then(setContact, () => setContact(null));
  }, []);
  return contact;
};

export const PrivacyScreen = (): JSX.Element => {
  const contact = useContact();
  return (
    <main class={styles.page}>
      <div class={styles.column}>
        <header class={styles.top}>
          <a class={styles.back} href={import.meta.env.BASE_URL}>
            <Icon name="arrow-left" size="s" />
            Volver al ingreso
          </a>
          <ThemeToggle label="Cambiar el modo" />
        </header>
        <article class={styles.sheet}>
          <img class={styles.onLight} src={logo} alt="Ferrebress" />
          <img class={styles.onDark} src={logoDark} alt="" />
          <PrivacyText contact={contact} />
        </article>
      </div>
    </main>
  );
};
