// CU-01: the signed-in user in the frame, with «Salir».
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Avatar, Icon, Menu, showToast } from "@modules/ui-kit/client/ui/index";
import { session } from "../session";
import { useGo } from "../useGo";
import styles from "./SidebarFoot.module.css";

// «Salir»: the session ends (CU-01) and Ingreso opens.
const logoutWith = (go: (screenId: string) => void) => (): void => {
  session.signOut();
  showToast({ text: "Saliste de Ferrebress", icon: "log-out" });
  setTimeout(() => go("login"), 900);
};

export const UserButton = (): JSX.Element => {
  const { user } = session;
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const go = useGo();
  const logout = logoutWith(go);
  return (
    <>
      <button
        type="button"
        class={styles.user}
        aria-haspopup="menu"
        aria-label={user.name}
        data-tip={user.name}
        data-tip-side="right"
        onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
      >
        <Avatar initials={user.initials} class={styles.avatar} />
        <span class={styles.userText}>
          <span class={styles.name}>{user.name}</span>
          <span class={styles.role}>{user.email}</span>
        </span>
        <Icon name="chevron-up" size="s" class={styles.userChev} />
      </button>
      {anchor && (
        <Menu
          anchor={anchor}
          side="top"
          items={[
            { icon: "settings", label: "Configuración", onClick: () => go("settings") },
            "separator",
            { icon: "log-out", label: "Salir", isDanger: true, onClick: logout },
          ]}
          onClose={() => setAnchor(null)}
        />
      )}
    </>
  );
};
