// RF-US-22 RF-US-23 RF-US-24 RF-US-28
import type { ComponentChildren, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { useLocation } from "preact-iso";
import { Empty, Icon, LoadFailed, useScreenTitle } from "@modules/ui-kit/client/ui/index";
import { environment } from "../environment";
import { findScreen } from "../findScreen";
import { movedScreen } from "../movedScreen";
import { routePath } from "../routePath";
import { screens } from "../screens";
import { session } from "../session";
import type { Lacking } from "./frameAlerts";
import { grantTexts } from "./grantTexts";
import styles from "./ScreenLacking.module.css";
import { useLacking } from "./useLacking";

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

// S7 UI-1 RF-CF-21: a device that never heard which installation this is lets nobody work until the server says it;
// it asks again by itself when the connection comes back and when the page is in sight again (environment.ts).
const UnknownInstallation = (): JSX.Element => {
  const [isRetrying, setIsRetrying] = useState(false);
  const retry = async (): Promise<void> => {
    setIsRetrying(true);
    await Promise.all([environment.ask(), session.load()]);
    setIsRetrying(false);
  };
  return (
    <LoadFailed
      isRetrying={isRetrying}
      onRetry={() => void retry()}
      text="Este dispositivo necesita conexión una vez para empezar."
    />
  );
};

// An address of before, whose part the person may see is a screen of its own now.
const Moved = ({ path }: { path: string }): null => {
  const { route } = useLocation();
  useEffect(() => route(routePath(path), true), [path]);
  return null;
};

// What it lacks; an address of before goes where its part is now.
const Lacks = ({ screenId, lacking }: { screenId: string; lacking: Lacking }): JSX.Element => {
  if (lacking.kind === "noRoles") return <NoRoles people={lacking.people} />;
  const path = movedScreen(screenId);
  return path ? <Moved path={path} /> : <NoPermission lacking={lacking} />;
};

export interface ScreenLackingProps {
  screenId: string;
  children: ComponentChildren;
}

// A screen opened from a list asks what its list does.
const entryOf = (screenId: string): string => screens.find(({ id }) => id === screenId)?.parent ?? screenId;

// What the frame shows instead of the screen while a permission is missing: the screen goes, and comes back by
// itself, loading again, once the permission arrives (RF-US-24). The notice names who can give it once the server
// says (RF-US-28). Before the account arrives, nothing: the screen would draw actions the person may not have.
// Without ever knowing the installation, «No se pudo cargar» (S7 UI-1).
export const ScreenLacking = ({ screenId, children }: ScreenLackingProps): JSX.Element | null => {
  const lacking = useLacking(entryOf(screenId));
  if (!session.isSettled) return null;
  if (environment.band.value === null) return <UnknownInstallation />;
  return lacking ? <Lacks screenId={screenId} lacking={lacking} /> : <>{children}</>;
};
