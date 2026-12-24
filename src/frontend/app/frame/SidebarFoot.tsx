// ADR-0009 RF-US-06: the foot of the side menu: the linked phone and the user's button.
import type { JSX } from "preact";
import { showToast } from "@modules/ui-kit/client/ui/index";
import { useLinkedPhone } from "@domain/LinkedPhone/useLinkedPhone";
import { UserButton } from "./UserButton";
import styles from "./SidebarFoot.module.css";

// The phone signed in with the same user works as this computer's barcode reader (RF-US-06); it shows while that
// phone has its channel open (ADR-0030 §3).
const LinkedPhone = ({ owner }: { owner: string }): JSX.Element => (
  <button
    type="button"
    class={styles.linked}
    aria-label="Celular conectado"
    data-tip="Celular conectado"
    data-tip-side="right"
    onClick={() =>
      showToast({ text: `El celular de «${owner}» está listo para escanear`, icon: "smartphone" })
    }
  >
    <span class={styles.dot} />
    <span class={styles.linkedLabel}>Celular conectado</span>
  </button>
);

export interface SidebarFootProps {
  isCollapsed: boolean;
}

export const SidebarFoot = ({ isCollapsed }: SidebarFootProps): JSX.Element => {
  const owner = useLinkedPhone();
  return (
    <div class={`${styles.foot} ${isCollapsed ? styles.isCollapsed : ""}`}>
      {owner !== null && <LinkedPhone owner={owner} />}
      <UserButton />
    </div>
  );
};
