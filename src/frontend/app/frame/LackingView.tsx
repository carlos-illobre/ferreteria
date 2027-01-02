// RF-US-22 RF-US-23 RF-US-24 RF-US-28: what a person reads instead of a screen they may not open, or without any role yet. Fetched apart: most never see it.
import type { ComponentChildren, JSX } from "preact";
import { useLocation } from "preact-iso";
import { Empty, Icon, useScreenTitle } from "@modules/ui-kit/client/ui/index";
import { findScreen } from "../findScreen";
import type { Lacking } from "./frameAlerts";
import { grantTexts } from "./grantTexts";
import styles from "./LackingView.module.css";

// RF-US-24: when the permission arrives the screen changes by itself.
const BY_ITSELF = "Cuando te lo den, esta pantalla cambia sola.";

const Card = ({ children }: { children: ComponentChildren }): JSX.Element => (
  <div class={styles.stage}>
    <div class={styles.card}>{children}</div>
  </div>
);

// RF-US-22: a screen the person may not open; the menu keeps what they may.
const NoPermission = ({ lacking }: { lacking: Extract<Lacking, { kind: "screen" }> }): JSX.Element => {
  const screen = findScreen(useLocation().path)?.title ?? "esta pantalla";
  return (
    <Card>
      <Empty
        icon="key-round"
        iconSize="xl"
        title="No tenés permiso para ver esta pantalla."
        badgeMotion="pop"
        isEntering
      >
        {lacking.roles && <p class={styles.need}>{grantTexts.need(screen, lacking.roles)}</p>}
        <p class={styles.who}>{grantTexts.who(lacking.people)}</p>
        <p class={styles.later}>{BY_ITSELF}</p>
      </Empty>
    </Card>
  );
};

// RF-US-23: an account without roles, instead of Vender; what anyone may do stays in the menu.
const NoRoles = ({ people }: { people: string[] }): JSX.Element => {
  useScreenTitle("Inicio");
  return (
    <Card>
      <Empty icon="user" iconSize="xl" title="Todavía no tenés permisos." badgeMotion="pulse" isEntering>
        <p class={styles.need}>Ya podés entrar, pero falta que te den un rol para empezar a trabajar.</p>
        <p class={styles.who}>{grantTexts.noRoles(people)}</p>
        <ul class={styles.anyone}>
          <li>
            <Icon name="settings" size="s" />
            Mientras tanto podés elegir tus preferencias en Configuración.
          </li>
          <li>
            <Icon name="message-square-text" size="s" />Y avisar un error o una mejora con el botón de mensaje
            de arriba.
          </li>
        </ul>
        <p class={styles.later}>Cuando te den un rol, esta pantalla cambia sola.</p>
      </Empty>
    </Card>
  );
};

export interface LackingViewProps {
  lacking: Lacking;
}

export const LackingView = ({ lacking }: LackingViewProps): JSX.Element =>
  lacking.kind === "noRoles" ? <NoRoles people={lacking.people} /> : <NoPermission lacking={lacking} />;
