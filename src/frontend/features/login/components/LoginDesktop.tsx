// CU-01
// The computer's entry: the original screen the owner chose, copied as is (lineamientos [SI]).
import type { JSX } from "preact";
import { ThemeToggle } from "@modules/ui-kit/client/ui/index";
import { DesktopPitch } from "./DesktopPitch";
import { DesktopEdges } from "./DesktopEdges";
import { DesktopScene } from "./DesktopScene";
import { SignInCard } from "./SignInCard";
import { useCanvasScale } from "./useCanvasScale";
import styles from "./LoginDesktop.module.css";

export const LoginDesktop = (): JSX.Element => {
  const canvas = useCanvasScale();
  return (
    <main class={styles.desk}>
      <div ref={canvas} class={styles.canvas}>
        <DesktopScene />
        <DesktopEdges />
        <div class={styles.left}>
          <DesktopPitch />
        </div>
        <div class={styles.right}>
          <SignInCard />
        </div>
        <ThemeToggle look="solid" label="Cambiar el modo" class={styles.mode} />
      </div>
    </main>
  );
};
