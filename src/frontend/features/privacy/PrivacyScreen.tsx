// RF-US-13 CU-01
// Privacidad: what Ferrebress keeps and why, readable without a session (Google asks for it to publish the
// sign-in). No frame: whoever reads it may not be in. The contact comes from the server (ADR-0031 §10).
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Icon, ThemeToggle } from "@modules/ui-kit/client/ui/index";
import logo from "@domain/Brand/logo.svg";
import logoDark from "@domain/Brand/logo-oscuro.svg";
import { getPrivacyContact } from "./api";
import { PrivacyText } from "./components/PrivacyText";
import styles from "./PrivacyScreen.module.css";

// The email to ask for one's data; null: none set, or the server did not answer (the page says to ask at the
// shop); undefined: still asking.
const useContact = (): string | null | undefined => {
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    getPrivacyContact().then(
      (contact) => setEmail(contact.email),
      () => setEmail(null),
    );
  }, []);
  return email;
};

export const PrivacyScreen = (): JSX.Element => {
  const email = useContact();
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
          <PrivacyText email={email} />
        </article>
      </div>
    </main>
  );
};
