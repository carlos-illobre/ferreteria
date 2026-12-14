import type { JSX } from "preact";
import { showToast } from "@lib/ui/index";
import { session } from "../session";
import { UserButton } from "./UserButton";
import styles from "./Sidebar.module.css";

// The phone signed in with the same user works as this computer's barcode reader (RF-US-06).
export const SidebarFoot = (): JSX.Element => (
  <div class={styles.foot}>
    <button
      type="button"
      class={styles.linked}
      aria-label="Celular conectado"
      data-tip="Celular conectado"
      data-tip-side="right"
      onClick={() =>
        showToast({
          text: `El celular de «${session.user.name}» está listo para escanear`,
          icon: "smartphone",
        })
      }
    >
      <span class={styles.dot} />
      <span class={styles.linkedLabel}>Celular conectado</span>
    </button>
    <UserButton />
  </div>
);
